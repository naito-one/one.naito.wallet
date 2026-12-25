<script setup lang="ts">
const sides = useInlineSides()
</script>

<template>
  <UPopover arrow :content="{ side: sides.end, align: 'start' }">
    <IconButton
      :label="$t('components.settingsAccessibilityVertical.tooltip')"
      square
      color="neutral"
      variant="outline"
      icon="material-symbols:accessibility-new-rounded"
    />

    <template #content>
      <div class="flex flex-col items-start gap-2 p-3">
        <SettingsLanguageSelector />
        <SettingsThemeSelector />
      </div>
    </template>
  </UPopover>
</template>
