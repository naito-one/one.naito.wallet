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

  // use the language-to-country mapping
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
    label: `${getEmojiFlag(l.code)} ${l.name}`,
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
    >
      <UIcon name="material-symbols:language" />
    </IconButton>
  </UDropdownMenu>
</template>
