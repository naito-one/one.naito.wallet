<script setup lang="ts">
// moves part of the record being edited to another category
import type * as schema from '~/db/schema'
import {
  calculationResult,
  moneySign,
  readAmount,
  subtractMoney,
  toMoney,
  type Money,
} from '~/lib/money'
import { noOpenAutoFocus } from '~/utils'

const props = defineProps<{
  /**
   * Categories the part can move to
   */
  categories: schema.Category[]
  /**
   * Amount the record form shows, without a sign
   */
  total: Money
  /**
   * Amount the moved part has to stay below
   */
  movable: Money
  currency: string
  decimals: number
}>()

const emit = defineEmits<{
  /**
   * The user moved `amount`, without a sign, to a category
   */
  move: [amount: Money, categoryId: string]
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()

useTip(
  'record-move-part',
  () => [
    {
      target: 'record-move-part',
      title: t('components.recordMovePartModal.tip.title'),
      body: t('components.recordMovePartModal.tip.body', {
        split: t('components.recordShares.add'),
      }),
    },
  ],
  () => open.value,
)

const typed = ref('')
const categoryId = ref<string | null>(null)

watch(open, () => {
  typed.value = ''
  categoryId.value = null
})

/**
 * Amount the user typed. Null while it isn't above zero and below `movable`
 */
const amount = computed(() => {
  const text = readAmount(typed.value)
  if (text === null) {
    return null
  }
  const read = toMoney(text, props.decimals)
  return moneySign(read) > 0 &&
    moneySign(subtractMoney(props.movable, read)) > 0
    ? read
    : null
})

const result = computed(() => calculationResult(typed.value, props.decimals))

const touch = useTouch()
const amountInput = useTemplateRef('amountInput')

/**
 * Write an operator where the cursor is. The number keypad of a phone can lack them
 */
function insertOperator(operator: string) {
  const input = amountInput.value?.inputRef
  if (!input) {
    return
  }
  // opens the keyboard again if the user closed it
  input.focus()
  input.setRangeText(
    operator,
    input.selectionStart ?? input.value.length,
    input.selectionEnd ?? input.value.length,
    'end',
  )
  typed.value = input.value
}

function onSubmit() {
  if (amount.value === null || !categoryId.value) {
    return
  }
  emit('move', amount.value, categoryId.value)
  open.value = false
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="$t('components.recordMovePartModal.title')"
    :description="$t('components.recordMovePartModal.description')"
    :content="noOpenAutoFocus"
  >
    <template #body>
      <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
        <UFormField
          :label="$t('general.amount')"
          :description="$t('components.recordMovePartModal.calculate')"
          required
          data-tip="record-move-part"
        >
          <UInput
            ref="amountInput"
            v-model="typed"
            inputmode="decimal"
            :placeholder="currency"
            :color="typed && amount === null ? 'error' : undefined"
            :highlight="Boolean(typed) && amount === null"
            class="w-full"
            :ui="{ base: result !== null && 'pe-28', trailing: 'max-w-28' }"
          >
            <template v-if="result !== null" #trailing>
              <span class="text-muted truncate">={{ result }}</span>
            </template>
          </UInput>
          <!-- preventing mousedown keeps the focus in the field, so the keyboard stays open -->
          <div
            v-if="touch"
            class="mt-2 grid grid-cols-4 gap-2"
            @mousedown.prevent
          >
            <UButton
              v-for="operator of ['+', '−', '×', '÷']"
              :key="operator"
              type="button"
              color="neutral"
              variant="subtle"
              size="lg"
              block
              @click="insertOperator(operator)"
            >
              {{ operator }}
            </UButton>
          </div>
          <template #help>
            <i18n-t
              scope="global"
              :keypath="
                amount === null
                  ? 'components.recordMovePartModal.limit'
                  : 'components.recordMovePartModal.rest'
              "
              tag="span"
              :class="typed && amount === null && 'text-error'"
            >
              <template #amount>
                <Money
                  :colored="false"
                  :amount="
                    amount === null ? movable : subtractMoney(total, amount)
                  "
                  :currency="currency"
                  :decimals="decimals"
                />
              </template>
            </i18n-t>
          </template>
        </UFormField>

        <UFormField :label="$t('general.category')" required>
          <CategoryPicker v-model="categoryId" :categories="categories" />
        </UFormField>

        <div class="mt-2 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="subtle"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton
            type="submit"
            block
            :disabled="amount === null || !categoryId"
          >
            {{ $t('components.recordMovePartModal.move') }}
          </UButton>
        </div>
      </form>
    </template>
  </UModal>
</template>
