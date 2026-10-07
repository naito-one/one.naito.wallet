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
  <IconButton
    :label="$t('general.theme')"
    square
    color="neutral"
    variant="soft"
    @click="isDark = !isDark"
  >
    <UIcon class="hidden dark:inline-block" :name="appConfig.ui.icons.dark" />
    <UIcon class="dark:hidden" :name="appConfig.ui.icons.light" />
  </IconButton>
</template>
