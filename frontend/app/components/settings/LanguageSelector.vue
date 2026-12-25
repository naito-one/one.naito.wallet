<script setup lang="ts">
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

const items = computed(() =>
  locales.value.map((l) => ({
    value: l.code,
    // Unicode isolate marks so the flag and name are in the expected order for RTL
    label: `${getEmojiFlag(l.code)} \u2068${l.name}\u2069`,
  })),
)

const chosen = computed({
  get: () => locale.value,
  set: (code) => void setLocale(code),
})
</script>

<template>
  <MenuSelect v-model="chosen" :items="items" :title="$t('general.language')">
    <UButton
      :label="$t('general.language')"
      color="neutral"
      variant="outline"
      icon="material-symbols:language"
    />
  </MenuSelect>
</template>
