import { myPart, shareTotal, sharesError } from '~/lib/debts'
import {
  type Money,
  moneySign,
  moneyText,
  negateMoney,
  readAmount,
  readDecimal,
  toMoney,
} from '~/lib/money'
import type { RecordShare } from '~/lib/records'
import { isPositive } from '~/utils'
import type { NewShareDebt, ShareRow } from '~/components/record/Shares.vue'
import { unsigned } from './movedParts'
import type { FormState, RecordFormProps, Refinement } from './state'
import type { FormAccounts } from './useAccounts'
import type { FormAmounts } from './useAmounts'
import type { FormDebtLink } from './useDebtLink'

/**
 * Get an empty debt share in the direction of `withShare`
 */
export function emptyShare(withShare: RecordFormProps['withShare']): ShareRow {
  return {
    key: crypto.randomUUID(),
    debtId: null,
    amount: '',
    owesMe: withShare !== 'iOwe',
  }
}

/**
 * The debt shares the entry is split into
 */
export function useShares(
  props: RecordFormProps,
  state: FormState,
  {
    accounts,
    amounts,
    debt,
  }: { accounts: FormAccounts; amounts: FormAmounts; debt: FormDebtLink },
) {
  const { t } = useI18n()

  /**
   * Debts the user created in a share's person picker
   */
  const newShareDebts = ref<NewShareDebt[]>([])

  /**
   * Whether the user tried to save since the form opened. Missing shares fields are only pointed out from then on
   */
  const triedSaving = ref(false)

  function reset() {
    newShareDebts.value = []
    triedSaving.value = false
  }

  /**
   * Debt shares to store with the entry. An entry on a debt or a transfer has none
   */
  const shareRows = computed(() =>
    amounts.transfer || debt.onDebt ? [] : state.shares,
  )

  /**
   * Signed amounts of the shares, negative when the person owes me. Null while a row has no person or no amount
   */
  const shares = computed((): RecordShare[] | null => {
    const decimals = accounts.accountsById.get(state.accountId)?.decimals
    const read: RecordShare[] = []
    for (const row of shareRows.value) {
      const text = row.amount ? readDecimal(row.amount) : null
      if (!row.debtId || text === null || !isPositive(text)) {
        return null
      }
      const amount = toMoney(text, decimals)
      read.push({
        debtId: row.debtId,
        value: row.owesMe ? negateMoney(amount) : amount,
      })
    }
    return read
  })

  /**
   * Message of what is wrong with the shares, or null when they can be stored
   */
  function problem() {
    if (shares.value === null) {
      return t('components.recordShares.incomplete')
    }
    const debtIds = shares.value.map((share) => share.debtId)
    if (new Set(debtIds).size < debtIds.length) {
      return t('components.recordShares.twice')
    }
    if (shares.value.length === 0) {
      return null
    }
    const error = sharesError(
      amounts.value,
      shares.value.map((share) => share.value),
    )
    return error ? t(`components.recordShares.${error}`) : null
  }

  /**
   * Message shown beside the shares. A missing person or amount waits for a save attempt, so a row being filled in isn't flagged
   */
  const message = computed(() => {
    if (shareRows.value.length === 0) {
      return undefined
    }
    if (shares.value === null && !triedSaving.value) {
      return undefined
    }
    return problem() ?? undefined
  })

  /**
   * My part of the entry, the amount stored on it once the shares are taken out. Null while an amount can't be read
   */
  const part = computed(() => {
    if (shares.value === null || readAmount(state.amount || '0') === null) {
      return null
    }
    return myPart(
      amounts.value,
      shares.value.map((share) => share.value),
    )
  })

  /**
   * Give the whole amount to the only share, if it is an "I owe" share without an amount. We only fill an empty share, so we never overwrite what the user typed
   */
  function fillOwedShare() {
    const [row, ...others] = state.shares
    if (
      row &&
      others.length === 0 &&
      !row.owesMe &&
      !row.amount &&
      amounts.readable
    ) {
      row.amount = moneyText(unsigned(amounts.value))
    }
  }

  /**
   * Show the stored shares of the entry, with the total in the amount field
   *
   * @param part My part, the stored value of the entry
   */
  function fill(part: Money, stored: RecordShare[]) {
    if (stored.length === 0) {
      state.shares = props.withShare ? [emptyShare(props.withShare)] : []
      fillOwedShare()
      return
    }
    state.shares = stored.map((share) => ({
      key: crypto.randomUUID(),
      debtId: share.debtId,
      amount: moneyText(share.value).replace(/^-/, ''),
      owesMe: moneySign(share.value) < 0,
    }))
    state.amount = moneyText(
      shareTotal(
        part,
        stored.map((share) => share.value),
      ),
    ).replace(/^-/, '')
    amounts.filled.amount = state.amount
  }

  /**
   * Get the debts the user created that a share still uses. We store them with the entry
   */
  function usedNewDebts() {
    const used = new Set(shares.value!.map((share) => share.debtId))
    return newShareDebts.value.filter((one) => used.has(one.id))
  }

  const refinements = computed((): Refinement[] => [
    {
      check: () => problem() === null,
      error: () => problem() ?? undefined,
      path: ['shares'],
    },
  ])

  return reactive({
    newShareDebts,
    triedSaving,
    reset,
    shares,
    message,
    part,
    fillOwedShare,
    fill,
    usedNewDebts,
    refinements,
  })
}

export type FormShares = ReturnType<typeof useShares>
