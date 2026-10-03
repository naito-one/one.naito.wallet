<template>
  <UPopover arrow :content="{ side: 'right', align: 'start' }">
    <UTooltip
      arrow
      :text="$t('components.settingsAccessibilityVertical.tooltip')"
    >
      <UButton square color="neutral" variant="soft">
        <UIcon name="material-symbols:accessibility-new-rounded" />
      </UButton>
    </UTooltip>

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
