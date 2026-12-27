<script setup lang="ts">
import {
  isDebtClosed,
  type DebtWithBalance,
} from '~/composables/useWalletDebts'
import { moneySign, negateMoney } from '~/lib/money'
import {
  type FormState,
  NEW_DEBT,
  type RecordFormProps,
} from '~/composables/recordForm/state'
import type { FormAccounts } from '~/composables/recordForm/useAccounts'
import type { FormAmounts } from '~/composables/recordForm/useAmounts'
import type { FormDebtLink } from '~/composables/recordForm/useDebtLink'
import type { FormShares } from '~/composables/recordForm/useShares'

const props = defineProps<{
  state: FormState
  debts: DebtWithBalance[]
  accounts: FormAccounts
  amounts: FormAmounts
  debt: FormDebtLink
  shares: FormShares
  withShare?: RecordFormProps['withShare']
}>()

const { t } = useI18n()

const debtItems = computed(() => [
  // no matter if editing a record, planned payment or occurrence, you can always link it to a new debt
  {
    value: NEW_DEBT,
    label: t('components.recordFormDebt.newDebt'),
    description: t('components.recordFormDebt.newDebtTooltip'),
    amount: null,
    debt: null,
  },
  // a closed debt is only offered while the entry is on it
  ...props.debts
    .filter((debt) => !isDebtClosed(debt) || debt.id === props.state.debtId)
    .map((debt) => {
      const sign = moneySign(debt.balance)
      return {
        value: debt.id,
        label:
          sign === 0
            ? debt.payee
            : t(`general.debts.${sign > 0 ? 'borrowed' : 'lent'}`, {
                payee: debt.payee,
              }),
        description: debt.description,
        // the label says who owes whom, so the amount shows without its sign
        amount: sign < 0 ? negateMoney(debt.balance) : debt.balance,
        debt,
      }
    }),
])

const debtLabel = computed(() => {
  // the record is linked to a debt. show who's debt or the fact that it's a new debt
  const link = props.debt.debtLink
  if (link) {
    const debt = props.debts.find((one) => one.id === link)
    return t('components.recordFormDebt.linkedTo', {
      name:
        debt?.payee ||
        props.state.payee ||
        t('components.recordFormDebt.newDebt'),
    })
  }

  // the record is not yet linked to a debt. propose to link it
  return t('components.recordFormDebt.linkDebt')
})

const [DefineDebtPicker, ReuseDebtPicker] = createReusableTemplate()
</script>

<template>
  <div>
    <DefineDebtPicker>
      <ItemPicker
        :model-value="state.debtId"
        :items="debtItems"
        :title="$t('components.recordFormDebt.linkDebt')"
        @update:model-value="debt.chooseDebt"
      >
        <template #item="{ item }">
          <span class="flex items-center gap-2">
            <span class="min-w-0 grow">
              {{ item.label }}
              <span
                v-if="item.description"
                class="text-muted block text-sm font-normal"
              >
                {{ item.description }}
              </span>
            </span>
            <Money
              v-if="item.debt"
              :colored="false"
              :amount="item.amount!"
              :currency="item.debt.currency"
              :decimals="item.debt.decimals"
              class="shrink-0"
            />
          </span>
        </template>
        <UTooltip
          arrow
          :text="
            amounts.transfer
              ? $t('components.recordFormDebt.linkDebtTransfer')
              : $t('components.recordFormDebt.linkDebt')
          "
        >
          <UButton
            type="button"
            color="neutral"
            variant="outline"
            block
            icon="material-symbols:handshake-outline-rounded"
            :disabled="amounts.transfer"
            class="min-w-0 grow basis-0"
          >
            {{ debtLabel }}
          </UButton>
        </UTooltip>
      </ItemPicker>
    </DefineDebtPicker>

    <!-- an entry is either split or on a debt. Splitting needs every row, so the debt button moves aside -->
    <RecordShares
      v-if="!debt.onDebt"
      v-model="state.shares"
      v-model:new-debts="shares.newShareDebts"
      :debts="debts"
      :total="amounts.readable ? amounts.value : null"
      :part="shares.part"
      :currency="amounts.currency"
      :decimals="accounts.accountsById.get(state.accountId)?.decimals ?? 2"
      :error="shares.message"
      :show-missing="shares.triedSaving"
      :disabled="amounts.transfer"
      :starts-split="Boolean(withShare)"
    >
      <template #aside>
        <ReuseDebtPicker />
      </template>
    </RecordShares>
    <div v-else class="flex gap-2">
      <ReuseDebtPicker />
      <IconButton
        type="button"
        :label="$t('components.recordFormDebt.unlinkDebt')"
        square
        icon="material-symbols:close-rounded"
        color="neutral"
        variant="ghost"
        @click="state.debtId = null"
      />
    </div>
  </div>
</template>
