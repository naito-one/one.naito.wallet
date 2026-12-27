<script setup lang="ts">
import { errorTooltipUi, type FormState } from '~/composables/recordForm/state'
import type { FormAccounts } from '~/composables/recordForm/useAccounts'
import type { FormAmounts } from '~/composables/recordForm/useAmounts'
import type { FormPeer } from '~/composables/recordForm/usePeer'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  state: FormState
  accounts: FormAccounts
  amounts: FormAmounts
  peer: FormPeer
  /**
   * Whether the Settle tab fixes the amount
   */
  settling: boolean
  /**
   * Validation error of the rate
   */
  rateError: string | undefined
}>()

const emit = defineEmits<{
  /**
   * The amount field lost focus
   */
  amountBlur: []
}>()

const { t } = useI18n()

/**
 * The amount field the user last clicked, until it loses focus. The tooltip shows when that field is `lockedAmount`
 */
const clickedAmount = ref<'amount' | 'toAmount' | null>(null)

/**
 * Tooltip of `lockedAmount`, with the wallet where the user can change that amount
 */
const lockedHintText = computed(() =>
  t('components.recordFormAmounts.peerAmount', {
    wallet: props.accounts.otherById.get(props.peer.peer?.accountId ?? '')
      ?.walletName,
  }),
)

function onAmountBlur() {
  clickedAmount.value = null
  emit('amountBlur')
}

const amountInput = useTemplateRef('amountInput')

// a transfer between currencies shows two amounts side by side, so each one is smaller
const { fontSize } = useAutoFitFontSize({
  target: amountInput,
  text: computed(() => String(props.state.amount ?? 0)),
  max: () => (props.amounts.exchanging ? 48 : 80),
  min: 20,
})

const toAmountInput = useTemplateRef('toAmountInput')

const { fontSize: toFontSize } = useAutoFitFontSize({
  target: toAmountInput,
  text: computed(() => String(props.state.toAmount ?? 0)),
  max: 48,
  min: 20,
})

defineExpose({
  focus() {
    runAfterRedraw().then(() => amountInput.value?.focus())
  },
})
</script>

<template>
  <!-- fixed height, so the form keeps its height when a transfer between currencies shows a second amount -->
  <div
    class="grid h-48 w-full content-center items-center gap-x-2 font-bold"
    :class="
      amounts.exchanging
        ? 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-y-1 px-4'
        : 'grid-cols-1 px-8'
    "
  >
    <template v-if="amounts.exchanging">
      <label for="amount" class="text-center text-xl">{{
        amounts.currency
      }}</label>
      <span class="text-center text-3xl select-none">{{
        amounts.leftPays ? '→' : '←'
      }}</span>
      <label for="toAmount" class="text-center text-xl">{{
        amounts.toCurrency
      }}</label>
    </template>
    <div class="relative flex min-w-0 items-center gap-2">
      <label
        for="amount"
        :style="{ fontSize: `${fontSize}px` }"
        class="shrink-0 text-end"
        :class="{ 'w-10': !amounts.exchanging }"
        >{{ amounts.leftPays ? '-' : '+' }}</label
      >
      <UTooltip
        :open="amounts.lockedAmount === 'amount' && clickedAmount === 'amount'"
        :text="lockedHintText"
        arrow
      >
        <input
          ref="amountInput"
          class="min-w-0 grow [appearance:textfield] border-0 border-b-2 border-current/25 bg-transparent text-end focus:border-current/60 focus:ring-0 focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          :class="[
            amounts.exchanging
              ? 'px-1'
              : amounts.results.amount === null
                ? 'ps-2 pe-[15%]'
                : 'px-2',
            // the Settle tab fixes the amount, so it doesn't look like a field
            {
              'border-transparent!':
                settling || amounts.lockedAmount === 'amount',
            },
          ]"
          :style="{ fontSize: `${fontSize}px` }"
          :aria-label="$t('general.amount')"
          id="amount"
          name="amount"
          v-model="state.amount"
          :readonly="settling || amounts.lockedAmount === 'amount'"
          type="text"
          @input="
            amounts.editExchange(
              'amount',
              ($event.target as HTMLInputElement).value,
            )
          "
          @click="clickedAmount = 'amount'"
          @blur="onAmountBlur"
          inputmode="decimal"
          placeholder="0"
        />
      </UTooltip>
      <output
        v-if="amounts.results.amount !== null"
        for="amount"
        :class="
          amounts.exchanging
            ? 'absolute inset-e-1 top-full text-base'
            : 'shrink-0 text-lg sm:text-2xl'
        "
        >={{ amounts.results.amount }}</output
      >
      <label v-if="!amounts.exchanging" for="amount" class="text-3xl">{{
        amounts.currency
      }}</label>
    </div>
    <template v-if="amounts.exchanging">
      <!-- the spacer balances the search button, so the rate stays centred under the arrow -->
      <div class="flex flex-col items-center gap-1">
        <UTooltip
          :open="Boolean(rateError)"
          :text="rateError"
          arrow
          :ui="errorTooltipUi"
          :content="{ side: 'bottom' }"
        >
          <input
            v-model="state.rate"
            type="text"
            inputmode="decimal"
            name="rate"
            :readonly="amounts.lockedAmount !== null"
            :aria-label="$t('components.recordFormAmounts.transferRate')"
            class="w-26 border-0 border-b-2 border-current/25 bg-transparent p-0 text-center text-base focus:border-current/60 focus:ring-0 focus:outline-none"
            :class="{ 'border-transparent!': amounts.lockedAmount !== null }"
            @input="
              amounts.editExchange(
                'rate',
                ($event.target as HTMLInputElement).value,
              )
            "
          />
        </UTooltip>
        <RateSearchButton
          :from="amounts.currency ?? ''"
          :to="amounts.toCurrency ?? ''"
          size="xs"
          variant="ghost"
          class="text-current hover:bg-current/10"
        />
      </div>
      <div class="relative flex min-w-0 items-center gap-2">
        <label
          for="toAmount"
          :style="{ fontSize: `${toFontSize}px` }"
          class="shrink-0"
          >{{ amounts.leftPays ? '+' : '-' }}</label
        >
        <UTooltip
          :open="
            amounts.lockedAmount === 'toAmount' && clickedAmount === 'toAmount'
          "
          :text="lockedHintText"
          arrow
        >
          <input
            ref="toAmountInput"
            id="toAmount"
            name="toAmount"
            v-model="state.toAmount"
            :readonly="amounts.lockedAmount === 'toAmount'"
            type="text"
            inputmode="decimal"
            placeholder="0"
            :aria-label="$t('components.recordFormAmounts.toAmount')"
            class="min-w-0 grow [appearance:textfield] border-0 border-b-2 border-current/25 bg-transparent px-1 text-end focus:border-current/60 focus:ring-0 focus:outline-none"
            :class="{
              'border-transparent!': amounts.lockedAmount === 'toAmount',
            }"
            :style="{ fontSize: `${toFontSize}px` }"
            @input="
              amounts.editExchange(
                'toAmount',
                ($event.target as HTMLInputElement).value,
              )
            "
            @click="clickedAmount = 'toAmount'"
            @blur="clickedAmount = null"
          />
        </UTooltip>
        <output
          v-if="amounts.results.toAmount !== null"
          for="toAmount"
          class="absolute inset-e-1 top-full text-base"
          >={{ amounts.results.toAmount }}</output
        >
      </div>
    </template>
  </div>
</template>
