<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { formatMoney } from '~/lib/money'
import { NUMBER_LOCALES, preferences, setPreferences } from '~/lib/preferences'

const props = defineProps<{
  walletId: string
}>()

const { t, localeProperties } = useI18n()

const main = useMainCurrency(() => props.walletId)

const hideAmounts = computed({
  get: () => preferences.value.hideAmounts,
  set: (value) => setPreferences({ hideAmounts: value }),
})

// the menu shows a sample amount under each option, because a locale tag alone doesn't tell the user what it looks like
function sample(locale: string) {
  return (
    main.value &&
    formatMoney(1234.56, main.value.currency, main.value.decimals, locale)
  )
}

const numberLocaleItems = computed<DropdownMenuItem[]>(() =>
  (['default', ...NUMBER_LOCALES] as const).map((locale) => ({
    label:
      locale === 'default'
        ? t('components.settingsPreferences.defaultNumberLocale')
        : locale,
    description: sample(
      locale === 'default' ? localeProperties.value.language! : locale,
    ),
    type: 'checkbox',
    checked: preferences.value.numberLocale === locale,
    onSelect() {
      setPreferences({ numberLocale: locale })
    },
  })),
)
</script>
<template>
  <div class="flex w-full flex-col items-center">
    <div class="my-6 flex w-full items-center gap-2 text-center">
      <div class="border-accented grow border-t"></div>
      <span>{{ $t('components.settingsPreferences.preferences') }}</span>
      <div class="border-accented grow border-t"></div>
    </div>

    <UCheckbox
      size="xl"
      v-model="hideAmounts"
      class="mb-2 ml-4 w-full"
      :label="$t('components.settingsPreferences.hideAmounts')"
    />
    <div class="flex w-full items-center gap-2">
      <UDropdownMenu :items="numberLocaleItems">
        <IconButton
          :label="$t('components.settingsPreferences.numberLocale')"
          square
          color="neutral"
          variant="soft"
          icon="material-symbols:tag-rounded"
        />
      </UDropdownMenu>
      <span>{{ $t('components.settingsPreferences.numberLocale') }}</span>
    </div>
  </div>
</template>
