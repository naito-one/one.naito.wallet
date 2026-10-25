<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

const { locale, locales, setLocale } = useI18n()

function getEmojiFlag(locale: string): string {
  const languageToCountry: Record<string, string> = {
    ar: 'sa', // Arabic -> Saudi Arabia
    en: 'gb', // English -> United Kingdom
    hi: 'in', // Hindi -> India
    ja: 'jp', // Japanese -> Japan
    zh: 'cn', // Chinese -> China
  }

  const baseLanguage = locale.split('-')[0]?.toLowerCase() || locale
  const countryCode = languageToCountry[baseLanguage] || locale.slice(0, 2)

  return countryCode
    .toUpperCase()
    .split('')
    .map((char) => String.fromCodePoint(0x1f1a5 + char.charCodeAt(0)))
    .join('')
}

const items = computed<DropdownMenuItem[]>(() =>
  locales.value.map((l) => ({
    // Unicode isolate marks so the flag and name are in the expected order for RTL
    label: `${getEmojiFlag(l.code)} \u2068${l.name}\u2069`,
    type: 'checkbox',
    checked: l.code === locale.value,
    onSelect() {
      void setLocale(l.code)
    },
  })),
)
</script>

<template>
  <UDropdownMenu :items="items">
    <IconButton
      :label="$t('general.language')"
      square
      color="neutral"
      variant="soft"
      icon="material-symbols:language"
    />
  </UDropdownMenu>
</template>
