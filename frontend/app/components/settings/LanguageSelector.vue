<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

const { locale, locales, setLocale } = useI18n()

/**
 * Flag and name of every locale, each written in its own language. A new locale needs an entry here
 */
const localeNames: Record<string, string> = {
  en: '🇬🇧 English',
  de: '🇩🇪 Deutsch',
  fr: '🇫🇷 Français',
}

const items = computed<DropdownMenuItem[]>(() =>
  locales.value.map((l) => ({
    label: localeNames[l.code] ?? l.code,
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
    <UButton
      square
      color="neutral"
      variant="soft"
      :aria-label="$t('general.language')"
    >
      <UIcon name="material-symbols:language" />
    </UButton>
  </UDropdownMenu>
</template>
