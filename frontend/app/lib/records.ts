import {
  and,
  desc,
  eq,
  getTableColumns,
  inArray,
  isNull,
  not,
} from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalDb, LocalTx } from '~/sync/store'
import { queryChunks } from '~/utils'
import { buildConflictUpdateColumns } from './shared'
import {
  debtCategory,
  defaultCategoryId,
  findKeyedCategory,
  isTransfer,
  MISSING_PATH,
  recordCategory,
  TRANSFERS,
} from './categories'
import {
  learnedRecords,
  nameKey,
  payeeNameKey,
  samePayee,
  type CategorisedRow,
} from './import/categorise'
import { moneyToNumber, negateMoney, toMoney, type Money } from './money'
import { convertMoney, rateInMain } from './rates'

/**
 * Form values of a record
 */
export interface RecordInput {
  accountId: string
  categoryId: string
  labelIds: string[]
  value: Money
  payee: string | null
  description: string | null
  datetime: Date
}

/**
 * Set the labels of each record to exactly the label ids given for it. Removed labels are soft deleted, so every device learns about it
 */
async function setLabels(tx: LocalTx, labelsByRecord: Map<string, string[]>) {
  const existing: schema.RecordLabel[] = []
  for (const chunk of queryChunks([...labelsByRecord.keys()])) {
    existing.push(
      ...(await tx
        .select()
        .from(schema.recordLabels)
        .where(inArray(schema.recordLabels.recordId, chunk))),
    )
  }
  const wanted = (row: schema.RecordLabel) =>
    labelsByRecord.get(row.recordId)!.includes(row.labelId)

  const revived = existing
    .filter((row) => wanted(row) && row.deleted)
    .map((row) => row.id)
  for (const chunk of queryChunks(revived)) {
    await tx
      .update(schema.recordLabels)
      .set({ deleted: false })
      .where(inArray(schema.recordLabels.id, chunk))
  }

  const removed = existing
    .filter((row) => !wanted(row) && !row.deleted)
    .map((row) => row.id)
  for (const chunk of queryChunks(removed)) {
    await tx
      .update(schema.recordLabels)
      .set({ deleted: true })
      .where(inArray(schema.recordLabels.id, chunk))
  }

  const held = new Set(existing.map((row) => `${row.recordId}:${row.labelId}`))
  const added = [...labelsByRecord].flatMap(([recordId, labelIds]) =>
    labelIds
      .filter((labelId) => !held.has(`${recordId}:${labelId}`))
      .map((labelId) => ({ recordId, labelId })),
  )
  for (const chunk of queryChunks(added, 2)) {
    await tx.insert(schema.recordLabels).values(chunk)
  }
}

/**
 * Debt share of a record or planned payment. The value is negative when the person owes me, positive when I owe them
 */
export interface RecordShare {
  debtId: string
  value: Money
}

/**
 * References and id of a record to insert
 */
export interface RecordLinks {
  debtId?: string | null
  transferId?: string | null
  shareOf?: string | null
  plannedId?: string | null
  /**
   * Record on the other side of a transfer to another wallet, see `records.peerId`
   */
  peerId?: string | null
  peerWalletId?: string | null
  /**
   * Debt shares of the record, see `records.shareOf`
   */
  shares?: RecordShare[]
  /**
   * Id of the share on each debt. Set for an occurrence of a planned payment, so every device writes the same rows
   */
  shareId?: (debtId: string) => string
  /**
   * Id of the record. Set for an occurrence of a planned payment, so every device writes the same row
   */
  id?: string
  /**
   * True to keep an existing record with `id` unchanged instead of failing. Used to validate an occurrence, because the user may have edited it since
   */
  ifAbsent?: boolean
}

/**
 * Store a record inside the caller's transaction
 *
 * @returns The record's id, even if it already existed
 */
export async function insertRecord(
  tx: LocalTx,
  input: RecordInput,
  links: RecordLinks = {},
) {
  const [id] = await insertRecords(
    tx,
    [{ input, links }],
    links.ifAbsent ? 'keep' : 'fail',
  )
  if (links.shares?.length) {
    await writeShares(tx, id!, input, links.shares, links.shareId)
  }
  return id!
}

/**
 * Store many records inside the caller's transaction, using a few queries for all of them
 *
 * @param onConflict What to do with a record stored under the same id: fail, keep it unchanged, or replace it. A deleted one is replaced unless we fail
 * @returns The records' ids, in order, even those that already existed
 */
export async function insertRecords(
  tx: LocalTx,
  records: {
    input: RecordInput
    links?: Omit<RecordLinks, 'ifAbsent' | 'shares' | 'shareId'>
  }[],
  onConflict: 'fail' | 'keep' | 'replace' = 'fail',
) {
  const created = new Date()
  const rows = records.map(({ input, links = {} }) => ({
    id: links.id ?? crypto.randomUUID(),
    accountId: input.accountId,
    categoryId: input.categoryId,
    debtId: links.debtId ?? null,
    transferId: links.transferId ?? null,
    shareOf: links.shareOf ?? null,
    plannedId: links.plannedId ?? null,
    peerId: links.peerId ?? null,
    peerWalletId: links.peerWalletId ?? null,
    value: input.value,
    payee: input.payee,
    description: input.description,
    datetime: input.datetime,
    created,
  }))
  const stored = new Set<string>()
  for (const chunk of queryChunks(rows, Object.keys(rows[0] ?? {}).length)) {
    if (onConflict === 'fail') {
      await tx.insert(schema.records).values(chunk)
      chunk.forEach((row) => stored.add(row.id))
      continue
    }
    // only set the labels on a row we stored, a row we kept keeps its own
    const written = await tx
      .insert(schema.records)
      .values(chunk)
      .onConflictDoUpdate({
        target: schema.records.id,
        set: {
          ...buildConflictUpdateColumns(
            schema.records,
            Object.keys(chunk[0]!) as (keyof (typeof chunk)[0])[],
          ),
          deleted: false,
        },
        // overwrite a deleted row, because its occurrence is offered again
        setWhere:
          onConflict === 'keep' ? eq(schema.records.deleted, true) : undefined,
      })
      .returning({ id: schema.records.id })
    written.forEach((row) => stored.add(row.id))
  }
  await setLabels(
    tx,
    new Map(
      records
        .map(({ input }, i) => [rows[i]!.id, input.labelIds] as const)
        .filter(([id]) => stored.has(id)),
    ),
  )
  await categorisePlanned(
    tx,
    rows.filter((row) => row.plannedId).map((row) => row.id),
  )
  return rows.map((row) => row.id)
}

/**
 * Give each planned payment still under the Missing category the category of its latest record among `recordIds`
 *
 * An import files a planned payment it can't categorise under Missing. Once the user categorises one of its records, the planned payment follows. A planned payment the user categorised keeps its category
 */
export async function categorisePlanned(tx: LocalTx, recordIds: string[]) {
  const records: {
    plannedId: string
    categoryId: string | null
    missingId: string
  }[] = []
  for (const chunk of queryChunks(recordIds)) {
    const found = await tx
      .select({
        plannedId: schema.planned.id,
        plannedCategoryId: schema.planned.categoryId,
        categoryId: schema.records.categoryId,
        idKey: schema.wallets.idKey,
      })
      .from(schema.records)
      .innerJoin(
        schema.planned,
        eq(schema.planned.id, schema.records.plannedId),
      )
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.planned.accountId),
      )
      .innerJoin(
        schema.wallets,
        eq(schema.wallets.id, schema.accounts.walletId),
      )
      .where(
        and(
          inArray(schema.records.id, chunk),
          not(schema.records.deleted),
          not(schema.planned.deleted),
        ),
      )
      .orderBy(desc(schema.records.datetime))
    for (const one of found) {
      const missingId = defaultCategoryId(one.idKey, MISSING_PATH)
      if (one.plannedCategoryId === missingId) {
        records.push({ ...one, missingId })
      }
    }
  }
  const done = new Set<string>()
  for (const { plannedId, categoryId, missingId } of records) {
    if (done.has(plannedId) || !categoryId || categoryId === missingId) {
      continue
    }
    done.add(plannedId)
    await tx
      .update(schema.planned)
      .set({ categoryId })
      .where(
        and(
          eq(schema.planned.id, plannedId),
          eq(schema.planned.categoryId, missingId),
        ),
      )
  }
}

/**
 * Returns true if a record with `id` is stored and not deleted
 */
export async function hasRecord(tx: LocalTx, id: string): Promise<boolean> {
  const [held] = await tx
    .select({ id: schema.records.id })
    .from(schema.records)
    .where(and(eq(schema.records.id, id), not(schema.records.deleted)))
  return Boolean(held)
}

/**
 * Get the value of the other half of a transfer of `value` from `fromAccountId` to `toAccountId`
 *
 * The opposite of `value`, rounded to the decimals of `toAccountId`. Converted when the currencies differ, at the rates of the wallet of `fromAccountId`. Each wallet's rates are relative to its own unit, so the rates of two wallets can't be mixed
 *
 * @throws Error if the wallet of `fromAccountId` holds no rate for the currency of `toAccountId`
 */
async function otherHalf(
  tx: LocalTx,
  value: Money,
  fromAccountId: string,
  toAccountId: string,
): Promise<Money> {
  const accounts = await tx
    .select({
      id: schema.accounts.id,
      walletId: schema.accounts.walletId,
      currency: schema.accounts.currency,
      rate: schema.accounts.rate,
      decimals: schema.accounts.decimals,
      main: { currency: schema.wallets.currency, rate: schema.wallets.rate },
    })
    .from(schema.accounts)
    .innerJoin(schema.wallets, eq(schema.wallets.id, schema.accounts.walletId))
    .where(inArray(schema.accounts.id, [fromAccountId, toAccountId]))
  const from = accounts.find((account) => account.id === fromAccountId)
  const to = accounts.find((account) => account.id === toAccountId)
  if (!from || !to || from.currency === to.currency) {
    return negateMoney(value)
  }
  const toRate =
    to.walletId === from.walletId
      ? rateInMain(to, to.main)
      : await walletRate(tx, from.walletId, from.main, to.currency)
  if (toRate === null) {
    throw new Error(`Wallet ${from.walletId} holds no rate for ${to.currency}`)
  }
  return negateMoney(
    toMoney(
      convertMoney(value, rateInMain(from, from.main), toRate),
      to.decimals,
    ),
  )
}

/**
 * Get the rate `walletId` holds for `currency`: its main currency's, or that of one of its accounts. Null if it holds none
 */
async function walletRate(
  tx: LocalTx,
  walletId: string,
  main: { currency: string; rate: string },
  currency: string,
): Promise<string | null> {
  if (main.currency === currency) {
    return main.rate
  }
  const [account] = await tx
    .select({ rate: schema.accounts.rate })
    .from(schema.accounts)
    .where(
      and(
        eq(schema.accounts.walletId, walletId),
        eq(schema.accounts.currency, currency),
        not(schema.accounts.deleted),
      ),
    )
    .limit(1)
  return account?.rate ?? null
}

/**
 * Store a transfer inside the caller's transaction
 *
 * Between two accounts of a wallet, it is two records referencing each other. To an account of another wallet, it is a transfer outside each wallet, see `insertPeer`
 *
 * `value` goes on `input.accountId` and `links.toValue` on `toAccountId`
 *
 * @param links Ids and `ifAbsent` for both records, set for an occurrence of a planned transfer. Without `toValue`, the opposite of `value` at the accounts' rates
 * @returns The id of the outgoing record
 */
export async function insertTransfer(
  tx: LocalTx,
  input: RecordInput,
  toAccountId: string,
  links: {
    fromId?: string
    toId?: string
    plannedId?: string | null
    ifAbsent?: boolean
    toValue?: Money
  } = {},
) {
  const fromId = links.fromId ?? crypto.randomUUID()
  // both records are written together, so if the first exists the second does too
  if (links.ifAbsent && (await hasRecord(tx, fromId))) {
    return fromId
  }
  const wallets = await accountWallets(tx, [input.accountId, toAccountId])
  const fromWallet = wallets.get(input.accountId)
  const toWallet = wallets.get(toAccountId)
  if (fromWallet && toWallet && fromWallet !== toWallet) {
    const peerId = await insertPeer(
      tx,
      { id: fromId, walletId: fromWallet },
      input,
      toAccountId,
      toWallet,
      links.toValue,
    )
    await insertRecord(tx, input, {
      id: fromId,
      peerId,
      peerWalletId: toWallet,
    })
    return fromId
  }
  const toId = links.toId ?? crypto.randomUUID()
  const toValue =
    links.toValue ??
    (await otherHalf(tx, input.value, input.accountId, toAccountId))
  await insertRecord(tx, input, {
    id: fromId,
    transferId: toId,
    plannedId: links.plannedId,
    ifAbsent: links.ifAbsent,
  })
  await insertRecord(
    tx,
    {
      ...input,
      accountId: toAccountId,
      value: toValue,
    },
    {
      id: toId,
      transferId: fromId,
      plannedId: links.plannedId,
      ifAbsent: links.ifAbsent,
    },
  )
  return fromId
}

/**
 * Store the other side of the transfer `from`, in another wallet, inside the caller's transaction
 *
 * It goes under the other wallet's transfers category. It gets no payee, description or labels, since those stay in the wallet of `from`
 *
 * @param input Fields of `from`
 * @param toValue Value of the other side. Undefined means the opposite of `input.value`, at the accounts' rates
 * @returns The id of the other side
 */
async function insertPeer(
  tx: LocalTx,
  from: { id: string; walletId: string },
  input: RecordInput,
  toAccountId: string,
  toWalletId: string,
  toValue: Money | undefined,
): Promise<string> {
  const categoryId = await findKeyedCategory(tx, toWalletId, TRANSFERS)
  if (!categoryId) {
    throw new Error(`Wallet ${toWalletId} has no transfers category`)
  }
  return insertRecord(
    tx,
    {
      accountId: toAccountId,
      categoryId,
      labelIds: [],
      value:
        toValue ??
        (await otherHalf(tx, input.value, input.accountId, toAccountId)),
      payee: null,
      description: null,
      datetime: input.datetime,
    },
    { peerId: from.id, peerWalletId: from.walletId },
  )
}

/**
 * Get the wallet of each account this device holds, by account id
 */
async function accountWallets(
  tx: LocalTx,
  accountIds: string[],
): Promise<Map<string, string>> {
  const rows = await tx
    .select({ id: schema.accounts.id, walletId: schema.accounts.walletId })
    .from(schema.accounts)
    .where(inArray(schema.accounts.id, accountIds))
  return new Map(rows.map((row) => [row.id, row.walletId]))
}

/**
 * References of an edited record
 */
export interface RecordEdit {
  /**
   * Debt of the record. Null removes it from its debt, undefined keeps its debt
   */
  debtId?: string | null
  /**
   * Receiving account, which makes the record a transfer
   *
   * An account of the wallet pairs the record with a record on that account. An account of another wallet links it to a record there, see `insertPeer`. Null soft deletes the paired record and drops the link to another wallet. Undefined keeps both
   */
  toAccountId?: string | null
  /**
   * Value of the paired record. Undefined means the opposite of the record's value, at the accounts' rates
   */
  toValue?: Money
  /**
   * Debt shares of the record. Undefined keeps its shares
   */
  shares?: RecordShare[]
}

/**
 * Update a record and its paired transfer record, inside the caller's transaction
 *
 * `links.toAccountId` can turn an expense into a transfer and back. If the paired record isn't stored on this device, we create a new one
 */
export async function writeRecord(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  links: RecordEdit = {},
): Promise<void> {
  const debtId = links.debtId === undefined ? record.debtId : links.debtId
  if (debtId && links.toAccountId) {
    throw new Error(
      `Record ${record.id} cannot be on debt ${debtId} and a transfer at once`,
    )
  }
  // known before writing, because `writePair` returns an id whenever the record ends up paired
  const paired =
    links.toAccountId === undefined
      ? Boolean(record.transferId)
      : Boolean(links.toAccountId)
  const fields = {
    ...input,
    categoryId: await editCategory(tx, record, input, debtId, paired),
  }
  const wallets = await accountWallets(
    tx,
    links.toAccountId ? [fields.accountId, links.toAccountId] : [],
  )
  const toWallet = links.toAccountId
    ? wallets.get(links.toAccountId)
    : undefined
  const across =
    toWallet !== undefined && toWallet !== wallets.get(fields.accountId)
  const transferId =
    links.toAccountId === undefined
      ? record.transferId
      : await writePair(
          tx,
          record,
          fields,
          across ? null : links.toAccountId,
          links.toValue,
        )
  const peer =
    links.toAccountId === undefined
      ? { peerId: record.peerId, peerWalletId: record.peerWalletId }
      : across
        ? await writePeer(
            tx,
            { id: record.id, walletId: wallets.get(fields.accountId)! },
            fields,
            links.toAccountId!,
            toWallet!,
            links.toValue,
            await recordPeer(tx, record),
          )
        : { peerId: null, peerWalletId: null }

  await tx
    .update(schema.records)
    .set({
      accountId: fields.accountId,
      debtId,
      transferId,
      ...peer,
      categoryId: fields.categoryId,
      value: fields.value,
      payee: fields.payee,
      description: fields.description,
      datetime: fields.datetime,
    })
    .where(eq(schema.records.id, record.id))
  await setLabels(tx, new Map([[record.id, fields.labelIds]]))
  await writeShares(tx, record.id, fields, links.shares)
  await categorisePlanned(tx, [record.id])

  if (links.toAccountId !== undefined || !transferId) {
    return
  }
  // the paired record keeps its account. We update it even when it is deleted
  const [pair] = await tx
    .select({ accountId: schema.records.accountId })
    .from(schema.records)
    .where(
      and(
        eq(schema.records.id, transferId),
        eq(schema.records.transferId, record.id),
      ),
    )
  if (!pair) {
    return
  }
  // a transfer can't be on a debt, so the debt checks below don't apply
  await tx
    .update(schema.records)
    .set({
      categoryId: fields.categoryId,
      value:
        links.toValue ??
        (await otherHalf(tx, fields.value, fields.accountId, pair.accountId)),
      payee: fields.payee,
      description: fields.description,
      datetime: fields.datetime,
    })
    .where(
      and(
        eq(schema.records.id, transferId),
        eq(schema.records.transferId, record.id),
      ),
    )
  await setLabels(tx, new Map([[transferId, fields.labelIds]]))
}

/**
 * Give a record exactly `shares`, one per debt, each with the account, date, description and labels of the record, inside the caller's transaction
 *
 * A share with the same sign as the record came out of it. One with the opposite sign was paid or received by the person, on top of the record. The record's value is my part either way
 *
 * @param shares Undefined keeps the shares the record has, and only updates them to match the record
 * @param shareId Id of a new share on each debt. Random when undefined
 */
async function writeShares(
  tx: LocalTx,
  recordId: string,
  input: RecordInput,
  shares: RecordShare[] | undefined,
  shareId?: (debtId: string) => string,
): Promise<void> {
  const walletId = await accountWallet(tx, input.accountId)
  // we ignore shares on the debts of another wallet. Nothing checks `shareOf`, so such a share can point here
  const held = (
    await tx
      .select({ record: schema.records, payee: schema.debts.payee })
      .from(schema.records)
      .innerJoin(schema.debts, eq(schema.debts.id, schema.records.debtId))
      .where(
        and(
          eq(schema.records.shareOf, recordId),
          eq(schema.debts.walletId, walletId),
        ),
      )
  ).map(({ record }) => record)
  const wanted =
    shares ??
    held
      .filter((row) => !row.deleted)
      .map((row) => ({ debtId: row.debtId!, value: row.value }))
  if (shares === undefined && wanted.length === 0) {
    return
  }

  const payees = new Map(
    (
      await tx
        .select({ id: schema.debts.id, payee: schema.debts.payee })
        .from(schema.debts)
        .where(
          inArray(
            schema.debts.id,
            wanted.map((share) => share.debtId),
          ),
        )
    ).map((debt) => [debt.id, debt.payee]),
  )
  // a live share wins over a deleted one on the same debt
  const byDebt = new Map(
    [...held]
      .sort((one, other) => Number(other.deleted) - Number(one.deleted))
      .map((row) => [row.debtId, row]),
  )
  for (const share of wanted) {
    const fields = {
      accountId: input.accountId,
      categoryId: await debtCategory(tx, walletId, share.value),
      labelIds: input.labelIds,
      value: share.value,
      payee: payees.get(share.debtId) ?? null,
      description: input.description,
      datetime: input.datetime,
    }
    const stored = byDebt.get(share.debtId)
    if (!stored) {
      await insertRecords(
        tx,
        [
          {
            input: fields,
            links: {
              id: shareId?.(share.debtId),
              debtId: share.debtId,
              shareOf: recordId,
            },
          },
        ],
        // validating an occurrence again also restores the shares deleted with its record
        'keep',
      )
      continue
    }
    await tx
      .update(schema.records)
      .set({
        accountId: fields.accountId,
        categoryId: fields.categoryId,
        value: fields.value,
        payee: fields.payee,
        description: fields.description,
        datetime: fields.datetime,
        deleted: false,
      })
      .where(eq(schema.records.id, stored.id))
    await setLabels(tx, new Map([[stored.id, fields.labelIds]]))
  }

  const kept = new Set(wanted.map((share) => share.debtId))
  // another device may have written a second live share on the same debt. We delete it too
  const removed = held
    .filter(
      (row) =>
        !row.deleted &&
        (!kept.has(row.debtId!) || byDebt.get(row.debtId) !== row),
    )
    .map((row) => row.id)
  if (removed.length > 0) {
    await softDeleteRecords(tx, removed)
  }
}

/**
 * Get the live debt shares of a record
 */
export async function recordShares(
  tx: LocalTx,
  record: schema.Record,
): Promise<schema.Record[]> {
  return tx
    .select()
    .from(schema.records)
    .where(
      and(
        eq(schema.records.shareOf, record.id),
        // a share is always on the account of its record. We ignore a share on another account
        eq(schema.records.accountId, record.accountId),
        not(schema.records.deleted),
      ),
    )
}

/**
 * Get the category of a record after an edit
 *
 * A debt record gets the category matching its sign. A transfer gets the `transfers` category. Other records keep the user's choice
 *
 * @param paired True if the record ends up paired
 */
async function editCategory(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  debtId: string | null,
  paired: boolean,
): Promise<string> {
  if (debtId) {
    return debtCategory(tx, await debtWallet(tx, debtId), input.value)
  }
  if (!paired) {
    return input.categoryId
  }
  const [category] = await tx
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.id, record.categoryId))
  const transfers = await findKeyedCategory(
    tx,
    await accountWallet(tx, input.accountId),
    TRANSFERS,
  )
  const categoryId = recordCategory({
    transfer: true,
    // a transfer keeps its category, because a wallet can have several categories with the `transfers` key
    stored: isTransfer(category, record.transferId) ? record.categoryId : null,
    transfers: transfers ?? undefined,
    chosen: input.categoryId,
  })
  if (!categoryId) {
    throw new Error(
      `Wallet has no "${TRANSFERS}" category to file record ${record.id} under`,
    )
  }
  return categoryId
}

/**
 * Update, create or delete the paired record of a transfer to match the edit
 *
 * @param toAccountId Receiving account. Null for a record without a pair
 * @param toValue Value of the paired record. Undefined means the opposite of the record's value, at the accounts' rates
 * @returns Id of the paired record. Null if there is none
 */
async function writePair(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  toAccountId: string | null,
  toValue: Money | undefined,
): Promise<string | null> {
  const held = await recordPair(tx, record)
  if (!toAccountId) {
    if (held) {
      // not `removeRecord`, because that would delete the edited record too
      await softDeleteRecords(tx, [held.id])
    }
    return null
  }
  const value =
    toValue ?? (await otherHalf(tx, input.value, input.accountId, toAccountId))
  if (!held) {
    // same planned payment as the edited record, so the schedule keeps producing both
    return insertRecord(
      tx,
      {
        ...input,
        accountId: toAccountId,
        value,
      },
      {
        transferId: record.id,
        plannedId: record.plannedId,
      },
    )
  }
  await tx
    .update(schema.records)
    .set({
      accountId: toAccountId,
      categoryId: input.categoryId,
      value,
      payee: input.payee,
      description: input.description,
      datetime: input.datetime,
    })
    .where(eq(schema.records.id, held.id))
  await setLabels(tx, new Map([[held.id, input.labelIds]]))
  return held.id
}

/**
 * Link a record to its other side on `toAccountId`, in another wallet, inside the caller's transaction
 *
 * The other side is only changed when the user picked another account for it in the same wallet, which moves it there. Otherwise a new one is written
 *
 * @param held The record's current other side, or null
 * @returns The link to store on the record
 */
async function writePeer(
  tx: LocalTx,
  record: { id: string; walletId: string },
  input: RecordInput,
  toAccountId: string,
  toWalletId: string,
  toValue: Money | undefined,
  held: schema.Record | null,
): Promise<{ peerId: string; peerWalletId: string }> {
  if (
    held?.peerWalletId === record.walletId &&
    held.accountId !== toAccountId
  ) {
    const wallets = await accountWallets(tx, [held.accountId])
    if (wallets.get(held.accountId) === toWalletId) {
      await tx
        .update(schema.records)
        .set({
          accountId: toAccountId,
          value:
            toValue ??
            (await otherHalf(tx, input.value, input.accountId, toAccountId)),
        })
        .where(eq(schema.records.id, held.id))
      return { peerId: held.id, peerWalletId: toWalletId }
    }
  }
  if (held?.accountId === toAccountId) {
    return { peerId: held.id, peerWalletId: toWalletId }
  }
  const peerId = await insertPeer(
    tx,
    record,
    input,
    toAccountId,
    toWalletId,
    toValue,
  )
  return { peerId, peerWalletId: toWalletId }
}

/**
 * Get the other side of a transfer to another wallet. Null if the two records don't point at each other, either is deleted, or the other side isn't stored
 */
export async function recordPeer(
  tx: LocalTx | LocalDb,
  record: schema.Record,
): Promise<schema.Record | null> {
  if (!record.peerId || record.deleted) {
    return null
  }
  const [peer] = await tx
    .select()
    .from(schema.records)
    .where(
      and(
        eq(schema.records.id, record.peerId),
        eq(schema.records.peerId, record.id),
        not(schema.records.deleted),
      ),
    )
  return peer ?? null
}

/**
 * Get the other side of a transfer to another wallet, when its date differs from the record's, or its amount when both accounts have the same currency
 *
 * Amounts in different currencies are both typed by the user, so we don't compare them
 *
 * @returns The other side, or null when it matches or there is none
 */
export async function peerMismatch(
  tx: LocalTx,
  recordId: string,
): Promise<schema.Record | null> {
  const pair = await peerWithCurrencies(tx, recordId)
  if (!pair) {
    return null
  }
  const { record, peer, sameCurrency, decimals } = pair
  const differs =
    record.datetime.getTime() !== peer.datetime.getTime() ||
    (sameCurrency &&
      moneyToNumber(peer.value) !==
        moneyToNumber(toMoney(negateMoney(record.value), decimals)))
  return differs ? peer : null
}

/**
 * Give the other side of a transfer to another wallet the date of the record, and its opposite amount when both accounts have the same currency, inside the caller's transaction
 */
export async function matchPeer(tx: LocalTx, recordId: string): Promise<void> {
  const pair = await peerWithCurrencies(tx, recordId)
  if (!pair) {
    return
  }
  const { record, peer, sameCurrency, decimals } = pair
  await tx
    .update(schema.records)
    .set({
      datetime: record.datetime,
      ...(sameCurrency
        ? { value: toMoney(negateMoney(record.value), decimals) }
        : {}),
    })
    .where(eq(schema.records.id, peer.id))
}

/**
 * Get a record, its other side in another wallet, whether their accounts have the same currency, and the decimals of the other side's account. Null without a pair
 */
async function peerWithCurrencies(tx: LocalTx, recordId: string) {
  const [record] = await tx
    .select()
    .from(schema.records)
    .where(eq(schema.records.id, recordId))
  const peer = record ? await recordPeer(tx, record) : null
  if (!record || !peer) {
    return null
  }
  const accounts = await tx
    .select({
      id: schema.accounts.id,
      currency: schema.accounts.currency,
      decimals: schema.accounts.decimals,
    })
    .from(schema.accounts)
    .where(inArray(schema.accounts.id, [record.accountId, peer.accountId]))
  const own = accounts.find((account) => account.id === record.accountId)
  const other = accounts.find((account) => account.id === peer.accountId)
  return {
    record,
    peer,
    sameCurrency: Boolean(own && other && own.currency === other.currency),
    // decimals of the other side's account
    decimals: other?.decimals,
  }
}

/**
 * Get the paired record of a transfer. Null if the records don't reference each other or the pair isn't stored
 */
export async function recordPair(
  tx: LocalTx,
  record: schema.Record,
): Promise<schema.Record | null> {
  if (!record.transferId) {
    return null
  }
  const [pair] = await tx
    .select()
    .from(schema.records)
    .where(
      and(
        eq(schema.records.id, record.transferId),
        eq(schema.records.transferId, record.id),
        not(schema.records.deleted),
      ),
    )
  return pair ?? null
}

/**
 * Get the debt shares of a record, as the form edits them
 */
export async function loadRecordShares(
  record: schema.Record,
): Promise<RecordShare[]> {
  const shares = await db.transaction((tx) => recordShares(tx, record))
  return shares.map((share) => ({ debtId: share.debtId!, value: share.value }))
}

/**
 * Get the records of a wallet that can be split with a debt, newest first: neither on a debt nor a transfer
 */
export async function loadSplittableRecords(
  walletId: string,
): Promise<schema.Record[]> {
  return db
    .select(getTableColumns(schema.records))
    .from(schema.records)
    .innerJoin(
      schema.accounts,
      eq(schema.accounts.id, schema.records.accountId),
    )
    .where(
      and(
        eq(schema.accounts.walletId, walletId),
        not(schema.accounts.deleted),
        not(schema.records.deleted),
        isNull(schema.records.debtId),
        isNull(schema.records.transferId),
      ),
    )
    .orderBy(desc(schema.records.datetime))
}

/**
 * Get the record a debt share was taken from, or null when it is gone
 */
export async function loadSharedRecord(
  share: schema.Record,
): Promise<schema.Record | null> {
  if (!share.shareOf) {
    return null
  }
  const [record] = await db
    .select()
    .from(schema.records)
    .where(
      and(
        eq(schema.records.id, share.shareOf),
        eq(schema.records.accountId, share.accountId),
        not(schema.records.deleted),
      ),
    )
  return record ?? null
}

/**
 * Get the paired record of a transfer, in its own transaction
 */
export async function loadRecordPair(
  record: schema.Record,
): Promise<schema.Record | null> {
  return db.transaction((tx) => recordPair(tx, record))
}

export async function accountWallet(tx: LocalTx, accountId: string) {
  const [account] = await tx
    .select({ walletId: schema.accounts.walletId })
    .from(schema.accounts)
    .where(eq(schema.accounts.id, accountId))
  if (!account) {
    throw new Error(`Account ${accountId} is not one the wallet holds`)
  }
  return account.walletId
}

async function debtWallet(tx: LocalTx, debtId: string) {
  const [debt] = await tx
    .select({ walletId: schema.debts.walletId })
    .from(schema.debts)
    .where(eq(schema.debts.id, debtId))
  if (!debt) {
    throw new Error(
      `Record points at debt ${debtId}, which the wallet does not hold`,
    )
  }
  return debt.walletId
}

/**
 * Soft delete a record, its paired transfer record and its debt shares, inside the caller's transaction
 */
export async function removeRecord(
  tx: LocalTx,
  record: schema.Record,
): Promise<void> {
  const shares = await recordShares(tx, record)
  await softDeleteRecords(tx, [
    record.id,
    ...(record.transferId ? [record.transferId] : []),
    ...shares.map((share) => share.id),
  ])
}

/**
 * Soft delete records and their labels
 */
async function softDeleteRecords(tx: LocalTx, ids: string[]): Promise<void> {
  await tx
    .update(schema.records)
    .set({ deleted: true })
    .where(inArray(schema.records.id, ids))
  await tx
    .update(schema.recordLabels)
    .set({ deleted: true })
    .where(inArray(schema.recordLabels.recordId, ids))
}

/**
 * Soft delete a record, its paired transfer record and its debt shares
 */
export async function deleteRecord(record: schema.Record): Promise<void> {
  await db.transaction((tx) => removeRecord(tx, record))
}

/**
 * A record or a planned payment whose category the user just changed
 */
export interface SamePayeeSource {
  table: 'records' | 'planned'
  id: string
}

/**
 * Get `source` as stored, and the ids of the other records and planned payments that `moveSamePayee` would move to its category
 *
 * The stored source is null when it is deleted
 */
export async function samePayeeRecords(
  tx: LocalDb | LocalTx,
  walletId: string,
  source: SamePayeeSource,
): Promise<{
  stored: (CategorisedRow & { categoryId: string | null }) | null
  ids: string[]
  plannedIds: string[]
}> {
  const stored =
    source.table === 'records'
      ? await storedRecord(tx, source.id)
      : await storedPlanned(tx, source.id)
  if (!stored?.categoryId || stored.transfer) {
    return { stored, ids: [], plannedIds: [] }
  }
  const [category] = await tx
    .select({ key: schema.categories.key })
    .from(schema.categories)
    .where(eq(schema.categories.id, stored.categoryId))
  if (!category || category.key) {
    return { stored, ids: [], plannedIds: [] }
  }
  const moves = (
    other: { id: string; categoryId: string | null } & CategorisedRow,
  ) =>
    other.id !== source.id &&
    other.categoryId !== stored.categoryId &&
    samePayee(other, stored)
  const ids = (await learnedRecords(tx, walletId))
    .filter(moves)
    .map((other) => other.id)
  // like the records, transfers, debts and planned payments under a category with a key stay where they are
  const plannedIds = (
    await tx
      .select({
        id: schema.planned.id,
        payee: schema.planned.payee,
        description: schema.planned.description,
        value: schema.planned.value,
        categoryId: schema.planned.categoryId,
      })
      .from(schema.planned)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.planned.accountId),
      )
      .innerJoin(
        schema.categories,
        eq(schema.categories.id, schema.planned.categoryId),
      )
      .where(
        and(
          eq(schema.accounts.walletId, walletId),
          not(schema.planned.deleted),
          isNull(schema.planned.toAccountId),
          isNull(schema.planned.debtId),
          isNull(schema.categories.key),
        ),
      )
  )
    .filter(moves)
    .map((one) => one.id)
  return { stored, ids, plannedIds }
}

async function storedRecord(tx: LocalDb | LocalTx, id: string) {
  const [record] = await tx
    .select({
      payee: schema.records.payee,
      description: schema.records.description,
      value: schema.records.value,
      categoryId: schema.records.categoryId,
      transferId: schema.records.transferId,
    })
    .from(schema.records)
    .where(and(eq(schema.records.id, id), not(schema.records.deleted)))
  return record ? { ...record, transfer: record.transferId !== null } : null
}

async function storedPlanned(tx: LocalDb | LocalTx, id: string) {
  const [planned] = await tx
    .select({
      payee: schema.planned.payee,
      description: schema.planned.description,
      value: schema.planned.value,
      categoryId: schema.planned.categoryId,
      toAccountId: schema.planned.toAccountId,
    })
    .from(schema.planned)
    .where(and(eq(schema.planned.id, id), not(schema.planned.deleted)))
  return planned ? { ...planned, transfer: planned.toAccountId !== null } : null
}

/**
 * Move the other records and the planned payments of a payee to the category the user gave `source`
 *
 * We only move those with money going the same way. Transfers, adjustments and debts stay where they are, and nothing moves into a category with a key
 *
 * @param categoryId Category the user was offered. Nothing moves if `source` is no longer in it
 * @returns How many records and planned payments moved
 */
export async function moveSamePayee(
  tx: LocalTx,
  walletId: string,
  source: SamePayeeSource,
  categoryId: string,
): Promise<number> {
  const { stored, ids, plannedIds } = await samePayeeRecords(
    tx,
    walletId,
    source,
  )
  if (stored?.categoryId !== categoryId) {
    return 0
  }
  if (ids.length > 0) {
    await tx
      .update(schema.records)
      .set({ categoryId })
      .where(inArray(schema.records.id, ids))
    await categorisePlanned(tx, ids)
  }
  if (plannedIds.length > 0) {
    await tx
      .update(schema.planned)
      .set({ categoryId })
      .where(inArray(schema.planned.id, plannedIds))
  }
  return ids.length + plannedIds.length
}

/**
 * Get the ids of the other records, planned payments and debts that `renameSamePayee` would rename
 *
 * An entry matches when its payee equals `oldPayee`, ignoring case, accents and punctuation. When `newPayee` is `oldPayee` without its codes, such as `MIGROS 4471` renamed to `Migros`, the records and planned payments with other codes match too. The records and planned payments of a debt follow their debt, whatever their own payee. We leave out the entries already spelled `newPayee`
 */
export async function samePayeeNames(
  tx: LocalDb | LocalTx,
  walletId: string,
  source: SamePayeeSource,
  oldPayee: string,
  newPayee: string,
): Promise<{ ids: string[]; plannedIds: string[]; debtIds: string[] }> {
  const key = nameKey(oldPayee)
  if (key === null) {
    return { ids: [], plannedIds: [], debtIds: [] }
  }
  // any other new name, such as `Migros Bern`, may be meant for that store only
  const dropsCodes =
    payeeNameKey(oldPayee) !== key &&
    payeeNameKey(oldPayee) === nameKey(newPayee)
  const payeeKeyOf = dropsCodes ? payeeNameKey : nameKey
  const payeeKey = payeeKeyOf(oldPayee)
  const debts = (
    await tx
      .select({ id: schema.debts.id, payee: schema.debts.payee })
      .from(schema.debts)
      .where(
        and(eq(schema.debts.walletId, walletId), not(schema.debts.deleted)),
      )
  ).filter((debt) => nameKey(debt.payee) === key)
  const debtIds = debts.map((debt) => debt.id)
  const renames = (other: {
    id: string
    payee: string | null
    debtId: string | null
  }) =>
    other.id !== source.id &&
    other.payee !== newPayee &&
    (other.debtId === null
      ? payeeKeyOf(other.payee) === payeeKey
      : debtIds.includes(other.debtId))
  const ids = (
    await tx
      .select({
        id: schema.records.id,
        payee: schema.records.payee,
        debtId: schema.records.debtId,
      })
      .from(schema.records)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.records.accountId),
      )
      .where(
        and(
          eq(schema.accounts.walletId, walletId),
          not(schema.records.deleted),
        ),
      )
  )
    .filter(renames)
    .map((record) => record.id)
  const plannedIds = (
    await tx
      .select({
        id: schema.planned.id,
        payee: schema.planned.payee,
        debtId: schema.planned.debtId,
      })
      .from(schema.planned)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.planned.accountId),
      )
      .where(
        and(
          eq(schema.accounts.walletId, walletId),
          not(schema.planned.deleted),
        ),
      )
  )
    .filter(renames)
    .map((planned) => planned.id)
  return {
    ids,
    plannedIds,
    debtIds: debts
      .filter((debt) => debt.payee !== newPayee)
      .map((debt) => debt.id),
  }
}

/**
 * Rename `oldPayee` to `newPayee` on the other records, planned payments and debts that carry it, after the user renamed it on `source`
 *
 * @returns How many records, planned payments and debts we renamed. None if `source` no longer carries `newPayee`
 */
export async function renameSamePayee(
  tx: LocalTx,
  walletId: string,
  source: SamePayeeSource,
  oldPayee: string,
  newPayee: string,
): Promise<number> {
  const stored =
    source.table === 'records'
      ? await storedRecord(tx, source.id)
      : await storedPlanned(tx, source.id)
  if (stored?.payee !== newPayee) {
    return 0
  }
  const { ids, plannedIds, debtIds } = await samePayeeNames(
    tx,
    walletId,
    source,
    oldPayee,
    newPayee,
  )
  if (ids.length > 0) {
    await tx
      .update(schema.records)
      .set({ payee: newPayee })
      .where(inArray(schema.records.id, ids))
  }
  if (plannedIds.length > 0) {
    await tx
      .update(schema.planned)
      .set({ payee: newPayee })
      .where(inArray(schema.planned.id, plannedIds))
  }
  if (debtIds.length > 0) {
    await tx
      .update(schema.debts)
      .set({ payee: newPayee })
      .where(inArray(schema.debts.id, debtIds))
  }
  return ids.length + plannedIds.length + debtIds.length
}
