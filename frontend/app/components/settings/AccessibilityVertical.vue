<script setup lang="ts">
const sides = useInlineSides()
</script>

<template>
  <UPopover arrow :content="{ side: sides.end, align: 'start' }">
    <IconButton
      :label="$t('components.settingsAccessibilityVertical.tooltip')"
      square
      color="neutral"
      variant="soft"
      icon="material-symbols:accessibility-new-rounded"
    />

    <template #content>
      <div class="flex flex-col gap-6 p-3">
        <div class="flex items-center gap-2">
          <SettingsLanguageSelector />
          <span>{{ $t('general.language') }}</span>
        </div>

        <div class="flex items-center gap-2">
          <SettingsThemeSelector />
          <span>{{ $t('general.theme') }}</span>
        </div>
      </div>
    </template>
  </UPopover>
</template>
