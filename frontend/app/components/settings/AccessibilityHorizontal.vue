<template>
  <div class="flex w-full flex-col items-center">
    <div class="my-6 flex w-full items-center gap-2 text-center">
      <div class="border-accented grow border-t"></div>
      <span>{{ $t('general.accessibility') }}</span>
      <div class="border-accented grow border-t"></div>
    </div>

    <div class="flex items-center gap-6">
      <div class="flex items-center gap-2">
        <span>{{ $t('general.language') }}</span>
        <SettingsLanguageSelector />
      </div>

      <div class="flex items-center gap-2">
        <span>{{ $t('general.theme') }}</span>
        <SettingsThemeSelector />
      </div>
    </div>
  </div>
</template>
