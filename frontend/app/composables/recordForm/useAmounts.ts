import * as z from 'zod'
import type * as schema from '~/db/schema'
import {
  calculationResult,
  isZeroMoney,
  type Money,
  moneyText,
  moneyToNumber,
  negateMoney,
  plainDecimal,
  readAmount,
  readDecimal,
  toMoney,
} from '~/lib/money'
import {
  editTransfer,
  rateBetween,
  rateInMain,
  rateText,
  type TransferField,
} from '~/lib/rates'
import { coercedString, isPositive } from '~/utils'
import { storedSides } from './sides'
import {
  type FormState,
  OUTSIDE,
  type RecordFormProps,
  type Refinement,
} from './state'
import type { FormAccounts } from './useAccounts'
import type { FormPeer } from './usePeer'
import type { FormSchedule } from './useSchedule'

/**
 * The amounts of the entry, the direction of the money, and the two sides of a transfer, between currencies included
 */
export function useAmounts(
  props: RecordFormProps,
  state: FormState,
  {
    accounts,
    peer,
    schedule,
  }: { accounts: FormAccounts; peer: FormPeer; schedule: FormSchedule },
) {
  const { t } = useI18n()
  const main = useMainCurrency()

  const transfer = computed(() => state.kind === 'transfer')

  /**
   * Amounts of the edited record as we filled them in. An amount the user leaves as it is keeps all its decimals
   */
  const filled = ref<{ amount: string | null; toAmount: string | null }>({
    amount: null,
    toAmount: null,
  })

  /**
   * Fields of a transfer between currencies, from the one the user changed longest ago to the latest. See `editTransfer`
   */
  const edited = ref<TransferField[]>([])

  /**
   * Whether the form writes a transfer between accounts of different currencies. Such a transfer stores an amount on each side
   *
   * A planned payment stores one amount. Its occurrences get the other amount from the rates when they are validated
   */
  const exchanging = computed(() => {
    const from = accounts.sideAccount(state.accountId)
    const to = accounts.sideAccount(state.toAccountId)
    return (
      transfer.value &&
      Boolean(from && to) &&
      from!.currency !== to!.currency &&
      !schedule.editingPlanned &&
      (Boolean(props.record) || !schedule.planning)
    )
  })

  /**
   * The amount field that shows the other side of a transfer to another wallet, or null. The user can only change that amount in the other wallet, so the field and the rate are read-only
   */
  const lockedAmount = computed<'amount' | 'toAmount' | null>(() => {
    const held = peer.peer?.accountId
    if (!held || !exchanging.value) {
      return null
    }
    if (state.toAccountId === held) {
      return 'toAmount'
    }
    return state.accountId === held ? 'amount' : null
  })

  /**
   * Get the rate this wallet holds for `currency`: its main currency's, or one of its accounts'. Null if it holds none
   *
   * An account of another wallet has a rate relative to that wallet's own unit, so a transfer converts with the rates of this wallet only
   */
  function walletRate(currency: string): string | null {
    if (!main.value) {
      return null
    }
    const account = props.accounts.find((one) => one.currency === currency)
    if (main.value.currency === currency || !account) {
      return main.value.currency === currency ? main.value.rate : null
    }
    return rateInMain(account, main.value)
  }

  /**
   * Get the stored rate between the two accounts of the transfer, rounded to 2 decimals. The form starts from it
   */
  function storedRate(): number | null {
    const from = accounts.sideAccount(state.accountId)
    const to = accounts.sideAccount(state.toAccountId)
    if (!from || !to || !main.value) {
      return null
    }
    const fromRate = walletRate(from.currency)
    const toRate = walletRate(to.currency)
    return fromRate === null || toRate === null
      ? null
      : rateBetween(fromRate, toRate)
  }

  /**
   * Read a field the user typed in. Null if it's empty or can't be read. Only the amounts can be calculations
   */
  function typedNumber(
    field: TransferField,
    value: string | null,
  ): number | null {
    const text =
      field === 'rate' ? readDecimal(value ?? '') : readAmount(value ?? '')
    return text === null ? null : Number(text)
  }

  /**
   * Apply what the user typed in one field of a transfer between currencies, and compute the field that follows
   *
   * The field the user typed in keeps its text, so typing `12.` isn't rewritten to `12`
   */
  function editExchange(field: TransferField, value: string | null) {
    const next = editTransfer(
      {
        amount: typedNumber('amount', state.amount),
        toAmount: typedNumber('toAmount', state.toAmount),
        rate: typedNumber('rate', state.rate),
        edited: edited.value,
      },
      field,
      typedNumber(field, value),
      {
        amount: accounts.sideAccount(state.accountId)?.decimals ?? 2,
        toAmount: accounts.sideAccount(state.toAccountId)?.decimals ?? 2,
      },
    )
    edited.value = next.edited
    // an amount we didn't recompute keeps its text, so a filled amount keeps all its decimals
    for (const key of ['amount', 'toAmount'] as const) {
      const computed = next[key]
      if (key !== field && computed !== typedNumber(key, state[key])) {
        state[key] = computed === null ? null : plainDecimal(computed)
      }
    }
    // round a rate we computed, so the field shows no float noise
    if (field !== 'rate') {
      state.rate = next.rate === null ? null : rateText(next.rate)
    }
  }

  /**
   * Start a transfer between currencies again from the stored rate, after the user picked an account or the form opened
   */
  function resetExchange() {
    // the stored rate and the amount the form holds give the received amount
    edited.value = ['toAmount', 'amount', 'rate']
    const rate = storedRate()
    state.rate = rate === null ? null : rateText(rate)
    editExchange('rate', state.rate)
    // the amount is the user's, the rate only a default, so editing the received amount changes the rate
    edited.value = ['toAmount', 'rate', 'amount']
    // the stored amount of the other side counts as the latest edit, so we never compute it
    const locked = lockedAmount.value
    if (locked) {
      state[locked] = moneyText(peer.peer!.value).replace(/^-/, '')
      editExchange(locked, state[locked])
    }
  }

  /**
   * Fill the amount the other half of a stored transfer received. Both amounts are stored, so the rate follows from them
   */
  function fillPair(pair: schema.Record | null) {
    resetExchange()
    if (pair && exchanging.value) {
      edited.value = ['rate', 'amount', 'toAmount']
      state.toAmount = moneyText(pair.value).replace(/^-/, '')
      filled.value.toAmount = state.toAmount
      editExchange('toAmount', state.toAmount)
    }
  }

  /**
   * Whether money leaves the account on the left of the form, or outside the wallet when the left side is outside
   *
   * A new transfer moves money from left to right. An edited transfer keeps the direction of its record
   */
  const leftPays = computed(() => {
    if (!transfer.value) {
      return state.kind !== 'income'
    }
    const record = props.record
    if (!record) {
      return true
    }
    const recordPays = moneyToNumber(record.value) < 0
    // money from outside the wallet puts the record's account on the right
    return state.toAccountId === record.accountId ? !recordPays : recordPays
  })

  /**
   * Read an amount field to store, signed by the direction of the money
   *
   * An amount the user left as we filled it keeps all its decimals. Any other is rounded to the decimals of its account. A field we can't read counts as zero, such as `-` while the user is typing. The form refuses to save it
   */
  function amountToStore(
    typed: string | null,
    filledText: string | null,
    accountId: string,
    negative: boolean,
  ): Money {
    const read = readAmount(typed ?? '') ?? '0'
    const amount =
      typed === filledText
        ? toMoney(read)
        : toMoney(read, accounts.sideAccount(accountId)?.decimals)
    return negative && !isZeroMoney(amount) ? negateMoney(amount) : amount
  }

  /**
   * Account of the amount field
   */
  const amountAccountId = computed(() =>
    // money from outside the wallet goes into the account on the right
    state.accountId === OUTSIDE ? state.toAccountId : state.accountId,
  )

  /**
   * Results of the calculations typed in the amount fields, see `calculationResult`
   */
  const results = computed(() => ({
    amount: calculationResult(
      state.amount ?? '',
      accounts.sideAccount(amountAccountId.value)?.decimals,
    ),
    toAmount: calculationResult(
      state.toAmount ?? '',
      accounts.sideAccount(state.toAccountId)?.decimals,
    ),
  }))

  /**
   * Amount on the left side of the form, signed by the direction of the money
   */
  const value = computed(() =>
    amountToStore(
      state.amount,
      filled.value.amount,
      amountAccountId.value,
      leftPays.value,
    ),
  )

  /**
   * Whether the amount field holds a number or a calculation
   */
  const readable = computed(() => readAmount(state.amount || '') !== null)

  /**
   * Amount the other account of a transfer between currencies gets, with the opposite sign of `value`
   *
   * Undefined when the form doesn't show it. The records code then converts at the stored rate
   */
  const toValue = computed(() => {
    const typed = readAmount(state.toAmount ?? '')
    if (!exchanging.value || typed === null) {
      return undefined
    }
    // the sign follows the direction of the money, whatever the user typed
    return amountToStore(
      typed.replace(/^-/, ''),
      filled.value.toAmount,
      state.toAccountId,
      !leftPays.value,
    )
  })

  /**
   * Accounts and amounts to store, see `storedSides`
   */
  const sides = computed(() =>
    storedSides(
      {
        transfer: transfer.value,
        accountId: state.accountId,
        toAccountId: state.toAccountId,
        value: value.value,
        toValue: toValue.value,
      },
      (id) => accounts.accountsById.has(id),
    ),
  )

  const currency = computed(
    () => accounts.sideAccount(amountAccountId.value)?.currency,
  )

  const toCurrency = computed(
    () => accounts.sideAccount(state.toAccountId)?.currency,
  )

  // leaving a transfer, replace outside with the default account
  watch(
    () => state.kind,
    (kind) => {
      if (
        kind !== 'transfer' &&
        (state.accountId === OUTSIDE || accounts.otherById.has(state.accountId))
      ) {
        state.accountId = accounts.accountItems[0]?.value ?? ''
      }
    },
  )

  const fields = computed(() => ({
    toAccountId: transfer.value
      ? coercedString.pipe(
          z.string().nonempty({ error: t('validation.nonempty') }),
        )
      : coercedString,
    toAmount: exchanging.value
      ? coercedString.pipe(
          z.string().refine((text) => readAmount(text) !== null, {
            error: t('validation.number'),
          }),
        )
      : z.unknown(),
    rate: exchanging.value
      ? coercedString.pipe(
          z.string().refine(isPositive, { error: t('validation.positive') }),
        )
      : z.unknown(),
  }))

  const refinements = computed((): Refinement[] => [
    // refuse the same account on both sides, outside included
    {
      check: (fields) =>
        !transfer.value || fields.accountId !== fields.toAccountId,
      error: t('components.recordFormSides.sameSide'),
      path: ['toAccountId'],
    },
    // the entry is stored in this wallet, so one side has to be in it
    {
      check: (fields) =>
        !transfer.value ||
        accounts.accountsById.has(fields.accountId) ||
        accounts.accountsById.has(fields.toAccountId),
      error: t('components.recordFormSides.noWalletSide'),
      path: ['toAccountId'],
    },
    // a new other side next to one we don't hold yet would count the transfer twice there
    {
      check: (fields) =>
        !transfer.value ||
        !peer.peerUnknown ||
        ![fields.accountId, fields.toAccountId].some(
          (id) =>
            accounts.otherById.get(id)?.walletId === props.record?.peerWalletId,
        ),
      error: t('components.recordFormSides.peerNotLoaded'),
      path: ['toAccountId'],
    },
    {
      check: (fields) =>
        !transfer.value ||
        !schedule.planning ||
        ![fields.accountId, fields.toAccountId].some((id) =>
          accounts.otherById.has(id),
        ),
      error: t('components.recordFormSides.plannedOtherWallet'),
      path: ['toAccountId'],
    },
  ])

  return reactive({
    transfer,
    filled,
    exchanging,
    lockedAmount,
    editExchange,
    resetExchange,
    fillPair,
    leftPays,
    results,
    value,
    readable,
    sides,
    currency,
    toCurrency,
    fields,
    refinements,
  })
}

export type FormAmounts = ReturnType<typeof useAmounts>
