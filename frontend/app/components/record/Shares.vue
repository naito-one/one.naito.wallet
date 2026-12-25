<script setup lang="ts">
import {
  isDebtClosed,
  type DebtWithBalance,
} from '~/composables/useWalletDebts'
import {
  type Money,
  divideMoney,
  moneySign,
  moneyText,
  negateMoney,
  readDecimal,
  toMoney,
} from '~/lib/money'
import { isPositive } from '~/utils'

/**
 * A debt share as the form holds it, before its amount is read
 */
export interface ShareRow {
  /**
   * Key of the row in the list
   */
  key: string
  /**
   * Debt of the share. Either a stored debt or one of `newDebts`. Null until the user picks one
   */
  debtId: string | null
  amount: string
  /**
   * True when the person owes me the share, false when I owe it to them
   */
  owesMe: boolean
}

/**
 * Debt the user created in a share's person picker. Stored with the entry, if a share still uses it
 */
export interface NewShareDebt {
  id: string
  payee: string
}

const props = defineProps<{
  debts: DebtWithBalance[]
  /**
   * Amount of the whole entry, before the shares are taken out. Null while it can't be read
   */
  total: Money | null
  /**
   * My part of the total, once the shares are taken out. Null while an amount can't be read
   */
  part: Money | null
  currency: string | undefined
  decimals: number
  /**
   * Message of what is wrong with the shares, shown beside their title
   */
  error?: string
  /**
   * Outline in red the persons and amounts still missing, once the user tried to save
   */
  showMissing?: boolean
  /**
   * Whether the entry can't be split, such as a transfer
   */
  disabled?: boolean
  /**
   * True when the form opened to split the entry, such as from the debts page
   */
  startsSplit?: boolean
}>()

defineSlots<{
  /**
   * Beside the button adding the first share, such as the button booking the entry on a debt. Gone once the entry is split
   */
  aside?: () => unknown
}>()

const rows = defineModel<ShareRow[]>({ required: true })
const newDebts = defineModel<NewShareDebt[]>('newDebts', { required: true })

const { t } = useI18n()

/**
 * True once the user added a share in this form
 */
const added = ref(false)

// we explain what a split can do once the user asked for one, and not on a record opened with its shares
useTip(
  'record-split',
  () => [
    {
      target: 'record-split',
      title: t('components.recordShares.tip.title'),
      body: t('components.recordShares.tip.body'),
    },
  ],
  () => (added.value || props.startsSplit) && rows.value.length > 0,
)

/**
 * Open debts, the ones the rows already use, and those created in this form
 */
const items = computed(() => {
  const used = new Set(rows.value.map((row) => row.debtId))
  return [
    ...props.debts
      .filter((debt) => !isDebtClosed(debt) || used.has(debt.id))
      .map((debt) => ({
        value: debt.id,
        label: debt.payee,
        description: debt.description,
      })),
    ...newDebts.value.map((debt) => ({ value: debt.id, label: debt.payee })),
  ]
})

const directionItems = computed(() => [
  { value: 'owesMe', label: t('components.recordShares.owesMe') },
  { value: 'iOwe', label: t('components.recordShares.iOwe') },
])

function add() {
  added.value = true
  rows.value = [
    ...rows.value,
    { key: crypto.randomUUID(), debtId: null, amount: '', owesMe: true },
  ]
}

/**
 * Store the amount of a share as typed, without minus signs. The direction picker gives the sign
 */
function setAmount(row: ShareRow, amount: string | number | null) {
  row.amount = String(amount ?? '').replace(/-/g, '')
}

/**
 * My part without its sign. The entry's kind already says whether it is money in or out
 */
const unsignedPart = computed(() =>
  props.part !== null && moneySign(props.part) < 0
    ? negateMoney(props.part)
    : props.part,
)

/**
 * Give every share and my part the same amount. My part takes the rounding difference
 */
function splitEvenly() {
  if (props.total === null) {
    return
  }
  const total =
    moneySign(props.total) < 0 ? negateMoney(props.total) : props.total
  const share = moneyText(
    toMoney(divideMoney(total, rows.value.length + 1), props.decimals),
  )
  for (const row of rows.value) {
    row.amount = share
  }
}

function amountMissing(row: ShareRow) {
  const amount = row.amount ? readDecimal(row.amount) : null
  return amount === null || !isPositive(amount)
}

function remove(key: string) {
  rows.value = rows.value.filter((row) => row.key !== key)
}

function createDebt(payee: string) {
  const id = crypto.randomUUID()
  newDebts.value = [...newDebts.value, { id, payee }]
  return id
}

function creatable(search: string) {
  const name = search.trim().toLowerCase()
  return (
    name !== '' &&
    !items.value.some((item) => item.label.toLowerCase() === name)
  )
}
</script>

<template>
  <UFormField
    :label="rows.length > 0 ? $t('components.recordShares.title') : undefined"
    :hint="error"
    :ui="{ hint: 'text-error' }"
  >
    <ul
      v-if="rows.length > 0"
      class="flex flex-col gap-2"
      data-tip="record-split"
    >
      <li v-for="row of rows" :key="row.key" class="flex items-center gap-2">
        <ItemPicker
          v-model="row.debtId"
          :items="items"
          :title="$t(row.owesMe ? 'general.payer' : 'general.payee')"
          creates
          :invalid="showMissing && !row.debtId"
          class="min-w-0 grow"
        >
          <template #after="{ search, choose }">
            <UButton
              v-if="creatable(search)"
              color="neutral"
              variant="subtle"
              block
              icon="material-symbols:add-rounded"
              @click="choose(createDebt(search.trim()))"
            >
              <span class="min-w-0 wrap-break-word">{{
                $t('components.recordShares.createDebt', {
                  payee: search.trim(),
                })
              }}</span>
            </UButton>
            <UButton
              color="error"
              variant="soft"
              block
              @click="remove(row.key)"
            >
              {{ $t('components.recordShares.remove') }}
            </UButton>
          </template>
        </ItemPicker>
        <TouchSelect
          :model-value="row.owesMe ? 'owesMe' : 'iOwe'"
          :items="directionItems"
          class="w-32 shrink-0"
          @update:model-value="row.owesMe = $event === 'owesMe'"
        />
        <UInput
          :model-value="row.amount"
          inputmode="decimal"
          :placeholder="currency"
          :aria-label="$t('components.recordShares.amount')"
          :color="showMissing && amountMissing(row) ? 'error' : undefined"
          :highlight="showMissing && amountMissing(row)"
          class="w-18 shrink-0"
          @update:model-value="setAmount(row, $event)"
        />
      </li>
    </ul>
    <!-- the line keeps its height while the part can't be read, so the buttons below don't move -->
    <div
      v-if="rows.length > 0"
      class="text-muted mt-2 flex min-h-5 items-center justify-between gap-2 text-sm"
    >
      <i18n-t
        scope="global"
        v-if="unsignedPart !== null && currency"
        keypath="components.recordShares.part"
        tag="span"
      >
        <template #amount>
          <Money
            :colored="false"
            :amount="unsignedPart"
            :currency="currency"
            :decimals="decimals"
          />
        </template>
      </i18n-t>
      <UTooltip :text="$t('components.recordShares.splitEvenlyTooltip')">
        <UButton
          type="button"
          size="sm"
          color="neutral"
          variant="subtle"
          :disabled="total === null"
          class="ms-auto shrink-0 px-4"
          @click="splitEvenly"
        >
          {{ $t('components.recordShares.splitEvenly') }}
        </UButton>
      </UTooltip>
    </div>
    <div class="flex gap-2" :class="{ 'mt-2': rows.length > 0 }">
      <UButton
        type="button"
        color="neutral"
        variant="subtle"
        block
        icon="material-symbols:group-add-outline-rounded"
        :disabled="disabled"
        class="min-w-0 grow basis-0"
        @click="add"
      >
        {{ $t('components.recordShares.add') }}
      </UButton>
      <slot v-if="rows.length === 0" name="aside" />
    </div>
  </UFormField>
</template>
