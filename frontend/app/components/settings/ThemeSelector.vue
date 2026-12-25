<script setup lang="ts">
const colorMode = useColorMode()
const appConfig = useAppConfig()

const isDark = computed({
  get() {
    return colorMode.value === 'dark'
  },
  set(_isDark: boolean) {
    colorMode.preference = _isDark ? 'dark' : 'light'
  },
})
</script>

<template>
  <UButton color="neutral" variant="subtle" @click="isDark = !isDark">
    <UIcon
      class="hidden size-5 dark:inline-block"
      :name="appConfig.ui.icons.dark"
    />
    <UIcon class="size-5 dark:hidden" :name="appConfig.ui.icons.light" />
    {{ $t('general.theme') }}
  </UButton>
</template>
