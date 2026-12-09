<script setup lang="ts">
import { MAX_DECIMALS, parseCurrency } from '~/lib/currencies'

const props = defineProps<{
  /**
   * Currencies the wallet already uses. We list them, and a typed currency matching one of them is written the same way
   */
  used: string[]
}>()

const currency = defineModel<string>('currency', { required: true })
const decimals = defineModel<number>('decimals', { required: true })

const { t } = useI18n()

const currencyItems = useCurrencyItems(() => [...props.used, currency.value])

/**
 * Get the currency the user typed, unless the list already has it
 */
function typed(search: string) {
  const parsed = parseCurrency(search, props.used)
  return parsed && !currencyItems.value.some((item) => item.value === parsed)
    ? parsed
    : null
}

// examples of currencies using these decimals
const PRESETS: Record<number, string> = {
  0: 'JPY, sats',
  2: 'USD, EUR',
  3: 'KWD, BHD',
  8: 'BTC',
  18: 'ETH',
}

const decimalItems = computed(() =>
  Array.from({ length: MAX_DECIMALS + 1 }, (_, count) => ({
    value: count,
    label: t('components.currencyInput.decimals', count),
    description: PRESETS[count],
  })),
)
</script>

<template>
  <div class="flex gap-2">
    <div class="w-0 grow">
      <ItemPicker
        :model-value="currency"
        :items="currencyItems"
        :title="$t('general.currency')"
        @update:model-value="currency = $event!"
      >
        <template #after="{ search, choose }">
          <UButton
            v-if="typed(search)"
            color="neutral"
            variant="soft"
            block
            icon="material-symbols:add-rounded"
            @click="choose(typed(search)!)"
          >
            {{
              $t('components.currencyInput.use', { currency: typed(search) })
            }}
          </UButton>
        </template>
      </ItemPicker>
    </div>
    <USelectMenu
      v-model="decimals"
      :items="decimalItems"
      value-key="value"
      :search-input="false"
      :aria-label="$t('components.currencyInput.decimalsLabel')"
      class="w-36"
    />
  </div>
</template>
