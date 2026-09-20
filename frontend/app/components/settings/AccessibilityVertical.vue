<template>
  <UPopover :content="{ side: 'right', align: 'start' }">
    <UButton
      square
      color="neutral"
      variant="soft"
      :aria-label="$t('general.accessibility')"
    >
      <UIcon name="material-symbols:accessibility-new-rounded" />
    </UButton>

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
