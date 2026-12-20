<script setup lang="ts">
import type { FormState } from '~/composables/recordForm/state'
import type { FormDebtLink } from '~/composables/recordForm/useDebtLink'

const props = defineProps<{
  state: FormState
  debt: FormDebtLink
  /**
   * Background of the tabs not chosen
   */
  background: string
}>()

const emit = defineEmits<{
  /**
   * The user pressed a tab with a pointer
   */
  pick: []
}>()

const { t } = useI18n()

/**
 * Kinds the tabs offer. A transfer can't be on a debt or shared with one
 */
const kindItems = computed(() => [
  { value: 'income', label: t('components.recordFormKinds.kinds.income') },
  { value: 'expense', label: t('components.recordFormKinds.kinds.expense') },
  ...(props.debt.onDebt || props.state.shares.length > 0
    ? []
    : [
        {
          value: 'transfer',
          label: t('components.recordFormKinds.kinds.transfer'),
        },
      ]),
  ...(props.debt.settleable
    ? [{ value: 'settle', label: t('components.recordFormKinds.kinds.settle') }]
    : []),
])

/**
 * Chosen tab
 */
const kindTab = computed({
  get: () => (props.debt.settlingDebt ? 'settle' : props.state.kind),
  set: (value: string) => {
    props.debt.settlingDebt = value === 'settle'
    if (value !== 'settle') {
      props.state.kind = value as FormState['kind']
    }
  },
})
</script>

<template>
  <ul class="flex w-full font-medium" data-tip="record-kinds">
    <li v-for="kind in kindItems" :key="kind.value" class="flex grow basis-0">
      <UTooltip
        arrow
        :content="{ side: 'bottom' }"
        :text="$t('components.recordFormKinds.kind')"
      >
        <!-- focus the amount on pointer press only, so keyboard users can keep using the arrow keys -->
        <label
          class="flex h-12 grow cursor-pointer items-center justify-center outline-current/50 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2"
          :style="{
            backgroundColor: kindTab !== kind.value ? background : undefined,
          }"
          @pointerup="emit('pick')"
        >
          <input
            class="sr-only"
            v-model="kindTab"
            :value="kind.value"
            type="radio"
            name="kind"
          />
          <span class="text-center">{{ kind.label }}</span>
        </label>
      </UTooltip>
    </li>
  </ul>
</template>
