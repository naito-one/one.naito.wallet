<script setup lang="ts">
import {
  currencyDecimals,
  isKnownCurrency,
  parseCurrency,
} from '~/lib/currencies'

const props = defineProps<{
  /**
   * Currencies the wallet already uses, with the decimals it stores for each. We list them, and a typed currency matching one of them is written the same way
   */
  used: ReadonlyMap<string, number>
}>()

const currency = defineModel<string>('currency', { required: true })
const decimals = defineModel<number>('decimals', { required: true })
/**
 * Name the wallet stores the chosen currency under, if the user renamed it. The form renames that currency on save
 */
const renamedFrom = defineModel<string | null>('renamedFrom', {
  default: null,
})

const usedNames = computed(() => [...props.used.keys()])

const currencyItems = useCurrencyItems(() => [
  ...usedNames.value,
  currency.value,
])

/**
 * Get the currency the user typed, unless the list already has it
 */
function typed(search: string) {
  const parsed = parseCurrency(search, usedNames.value)
  return parsed && !currencyItems.value.some((item) => item.value === parsed)
    ? parsed
    : null
}

function pick(picked: string) {
  currency.value = picked
  decimals.value = currencyDecimals(picked, props.used.get(picked))
  renamedFrom.value = null
}

const pickerOpen = ref(false)
const modalOpen = ref(false)

// the custom currency the modal edits. `from` is the name the wallet stores it under, or null for a currency the wallet doesn't use yet
const edited = ref<{ name: string; decimals: number; from: string | null }>({
  name: '',
  decimals: 2,
  from: null,
})

// a currency the browser knows needs no name or decimals from the user, so only a custom one opens the modal
function add(name: string) {
  pickerOpen.value = false
  if (isKnownCurrency(name)) {
    pick(name)
    return
  }
  edited.value = { name, decimals: 2, from: null }
  modalOpen.value = true
}

function edit() {
  const from =
    renamedFrom.value ??
    (props.used.has(currency.value) ? currency.value : null)
  edited.value = { name: currency.value, decimals: decimals.value, from }
  modalOpen.value = true
}

function save(name: string, chosen: number) {
  const from = edited.value.from
  currency.value = name
  decimals.value = chosen
  renamedFrom.value = from !== null && from !== name ? from : null
}
</script>

<template>
  <div class="flex gap-2">
    <div class="w-0 grow">
      <ItemPicker
        v-model:open="pickerOpen"
        :model-value="currency"
        :items="currencyItems"
        :title="$t('general.currency')"
        creates
        @update:model-value="pick($event!)"
      >
        <template #after="{ search }">
          <UButton
            v-if="typed(search)"
            color="neutral"
            variant="soft"
            block
            icon="material-symbols:add-rounded"
            @click="add(typed(search)!)"
          >
            {{
              $t('components.currencyInput.use', { currency: typed(search) })
            }}
          </UButton>
        </template>
      </ItemPicker>
    </div>
    <IconButton
      v-if="currency && !isKnownCurrency(currency)"
      :label="$t('components.currencyInput.edit')"
      color="neutral"
      variant="soft"
      icon="material-symbols:edit-outline-rounded"
      @click="edit"
    />

    <CurrencyModal
      v-model:open="modalOpen"
      :currency="edited"
      :taken="usedNames.filter((name) => name !== edited.from)"
      :shared="edited.from !== null"
      @save="save"
    />
  </div>
</template>
