<script setup lang="ts">
import {
  errorTooltipUi,
  type FormState,
  OUTSIDE,
} from '~/composables/recordForm/state'
import type { FormAccounts } from '~/composables/recordForm/useAccounts'
import type { FormAmounts } from '~/composables/recordForm/useAmounts'
import type { FormPeer } from '~/composables/recordForm/usePeer'
import type { FormSchedule } from '~/composables/recordForm/useSchedule'

type PickerField = 'accountId' | 'toAccountId' | 'categoryId'

const props = defineProps<{
  state: FormState
  accounts: FormAccounts
  amounts: FormAmounts
  peer: FormPeer
  schedule: FormSchedule
  /**
   * Whether the entry is on a debt, which sets its category
   */
  onDebt: boolean
  /**
   * Background of the picker buttons
   */
  background: string
  /**
   * Get the validation error of a field
   */
  error: (name: PickerField) => string | undefined
  /**
   * Remove the validation errors of fields
   */
  clearErrors: (...names: PickerField[]) => void
}>()

const { t } = useI18n()

const pickingFrom = ref(false)
const pickingTo = ref(false)

/**
 * Accounts a transfer can use, plus outside the wallet
 *
 * Records can also use the accounts of other wallets the user can write to, grouped by wallet. The current account of the other side is always listed, so the picker can show it. Planned payments can't use other wallets
 */
const transferItems = computed(() => [
  ...props.accounts.accountItems,
  { value: OUTSIDE, label: t('general.outside'), group: '' },
  ...(props.schedule.editingPlanned || props.schedule.validating
    ? []
    : props.accounts.otherAccounts
        .filter(
          (account) =>
            account.canWrite || account.id === props.peer.peer?.accountId,
        )
        .map((account) => ({
          value: account.id,
          label: account.name,
          group: account.walletName,
        }))),
])

/**
 * Label of the first picker. It picks the account, or one side of a transfer
 */
const fromLabel = computed(() =>
  props.amounts.transfer
    ? t(
        `components.recordFormSides.${props.amounts.leftPays ? 'fromAccount' : 'toAccount'}`,
      )
    : t('general.account'),
)

/**
 * Label of the second picker. It picks the other side of a transfer, or the category
 */
const toLabel = computed(() =>
  props.amounts.transfer
    ? t(
        `components.recordFormSides.${props.amounts.leftPays ? 'toAccount' : 'fromAccount'}`,
      )
    : t('general.category'),
)

/**
 * Validation error of the second picker. It picks the destination account of a transfer, or the category otherwise
 */
const toError = computed(() =>
  props.error(props.amounts.transfer ? 'toAccountId' : 'categoryId'),
)

/**
 * Get the name of an account, or of outside the wallet
 */
function sideName(id: string) {
  if (id === OUTSIDE) {
    return t('general.outside')
  }
  return props.accounts.sideAccount(id)?.name ?? t('general.choose')
}

/**
 * Get the label above a side of a transfer on an account of another wallet, such as "To Shared". Null for any other side
 *
 * @param pays Whether money leaves that side
 */
function otherWalletLabel(id: string | null, pays: boolean): string | null {
  const other = id ? props.accounts.otherById.get(id) : undefined
  if (!props.amounts.transfer || !other) {
    return null
  }
  return t(`components.recordFormSides.${pays ? 'fromWallet' : 'toWallet'}`, {
    wallet: other.walletName,
  })
}

function chooseFrom(id: string | null) {
  props.state.accountId = id!
  props.amounts.resetExchange()
  // a new source account may fix the same-account error
  props.clearErrors('accountId', 'toAccountId')
}

function chooseTo(id: string | null) {
  props.state.toAccountId = id!
  props.amounts.resetExchange()
  props.clearErrors('toAccountId')
}

function chooseCategory(id: string | null) {
  props.state.categoryId = id
  props.clearErrors('categoryId')
}

// the button of the category or destination account picker, whichever the kind uses
const [DefineToButton, ReuseToButton] = createReusableTemplate()
</script>

<template>
  <ul class="flex w-full">
    <!-- account / from account -->
    <li class="flex min-w-0 grow basis-0">
      <ItemPicker
        v-model:open="pickingFrom"
        :model-value="state.accountId"
        :items="amounts.transfer ? transferItems : accounts.accountItems"
        :title="fromLabel"
        @update:model-value="chooseFrom"
      >
        <UTooltip
          :open="!pickingFrom && Boolean(error('accountId'))"
          :text="error('accountId')"
          arrow
          :ui="errorTooltipUi"
          :content="{ side: 'top' }"
        >
          <button
            type="button"
            class="flex h-14 w-full min-w-0 cursor-pointer flex-col items-center justify-center px-2 text-center outline-current/50 focus-visible:outline-2 focus-visible:-outline-offset-2"
            :style="{ backgroundColor: background }"
          >
            <span class="text-sm opacity-75">{{
              otherWalletLabel(state.accountId, amounts.leftPays) ?? fromLabel
            }}</span>
            <span class="text-medium max-w-full truncate">{{
              sideName(state.accountId)
            }}</span>
          </button>
        </UTooltip>
      </ItemPicker>
    </li>
    <!-- category / to account -->
    <li class="flex min-w-0 grow basis-0" v-if="!onDebt">
      <DefineToButton>
        <UTooltip
          :open="!pickingTo && Boolean(toError)"
          :text="toError"
          arrow
          :ui="errorTooltipUi"
          :content="{ side: 'top' }"
        >
          <button
            type="button"
            class="flex h-14 w-full min-w-0 cursor-pointer flex-col items-center justify-center px-2 text-center outline-current/50 focus-visible:outline-2 focus-visible:-outline-offset-2"
            :style="{ backgroundColor: background }"
          >
            <span class="text-sm opacity-75">{{
              otherWalletLabel(state.toAccountId, !amounts.leftPays) ?? toLabel
            }}</span>
            <span class="text-medium max-w-full truncate">{{
              amounts.transfer
                ? sideName(state.toAccountId)
                : (accounts.categoriesById.get(state.categoryId ?? '')?.name ??
                  $t('general.choose'))
            }}</span>
          </button>
        </UTooltip>
      </DefineToButton>
      <ItemPicker
        v-if="amounts.transfer"
        v-model:open="pickingTo"
        :model-value="state.toAccountId"
        :items="transferItems"
        :title="toLabel"
        @update:model-value="chooseTo"
      >
        <ReuseToButton />
      </ItemPicker>
      <CategoryPicker
        v-else
        v-model:open="pickingTo"
        :model-value="state.categoryId"
        :categories="accounts.chosenCategories"
        :title="toLabel"
        @update:model-value="chooseCategory"
      >
        <ReuseToButton />
      </CategoryPicker>
    </li>
  </ul>
</template>
