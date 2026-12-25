<script setup lang="ts">
import {
  isKnownCurrency,
  MAX_CURRENCY_LENGTH,
  MAX_DECIMALS,
} from '~/lib/currencies'

const props = defineProps<{
  /**
   * Name and decimals the fields start with
   */
  currency: { name: string; decimals: number }
  /**
   * Currencies the new name can't take, because the wallet already uses them
   */
  taken: string[]
  /**
   * Whether the wallet already uses the currency, so a change applies everywhere it is used
   */
  shared: boolean
}>()

const emit = defineEmits<{
  save: [name: string, decimals: number]
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()

const name = ref('')
const decimals = ref(2)

watch(open, (opened) => {
  if (opened) {
    name.value = props.currency.name
    decimals.value = props.currency.decimals
  }
})

const error = computed(() => {
  const trimmed = name.value.trim()
  if (trimmed === '') {
    return t('validation.nonempty')
  }
  if ([...trimmed].length > MAX_CURRENCY_LENGTH) {
    return t('validation.maxLength', { max: MAX_CURRENCY_LENGTH })
  }
  const upper = trimmed.toUpperCase()
  if (
    isKnownCurrency(upper) ||
    props.taken.some((currency) => currency.toUpperCase() === upper)
  ) {
    return t('components.currencyModal.exists', { currency: trimmed })
  }
  return null
})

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
    label: t('components.currencyModal.decimals', count),
    description: PRESETS[count],
  })),
)

function save() {
  if (error.value) {
    return
  }
  emit('save', name.value.trim(), decimals.value)
  open.value = false
}
</script>

<template>
  <UModal v-model:open="open" :title="$t('components.currencyModal.title')">
    <template #body>
      <form @submit.prevent="save">
        <UFormField
          required
          :label="$t('general.name')"
          :error="error ?? false"
        >
          <UInput v-model="name" />
        </UFormField>

        <UFormField
          :label="$t('components.currencyModal.decimalsLabel')"
          class="mt-2"
        >
          <TouchSelect
            v-model="decimals"
            :items="decimalItems"
            :aria-label="$t('components.currencyModal.decimalsLabel')"
            class="w-full"
          />
        </UFormField>

        <p v-if="shared" class="text-muted mt-4 text-sm">
          {{
            $t('components.currencyModal.shared', { currency: currency.name })
          }}
        </p>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="subtle"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton type="submit" block :disabled="Boolean(error)">
            {{ $t('general.confirm') }}
          </UButton>
        </div>
      </form>
    </template>
  </UModal>
</template>
