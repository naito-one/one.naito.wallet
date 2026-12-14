<script setup lang="ts">
import { formatMoney } from '~/lib/money'
import { NUMBER_LOCALES, preferences, setPreferences } from '~/lib/preferences'

const { t, localeProperties } = useI18n()

const main = useMainCurrency()

const hideAmounts = computed({
  get: () => preferences.value.hideAmounts,
  set: (value) => setPreferences({ hideAmounts: value }),
})

/**
 * Whether the user opted in to the phone's backups. Null outside the apps
 */
const backup = ref<boolean | null>(null)
/**
 * The phone's platform. Decides who stores the backup. Null outside the apps
 */
const platform = ref<'android' | 'ios' | null>(null)
// a native preference, since the code applying it can't read the WebView's storage
const BACKUP_KEY = 'nt1:wallet:backup'
onMounted(async () => {
  if (!import.meta.native) return
  const { Capacitor } = await import('@capacitor/core')
  const { Preferences } = await import('@capacitor/preferences')
  backup.value = (await Preferences.get({ key: BACKUP_KEY })).value === 'true'
  platform.value = Capacitor.getPlatform() as 'android' | 'ios'
})
const explainingBackup = ref(false)
async function setBackup(value: boolean) {
  const { Preferences } = await import('@capacitor/preferences')
  await Preferences.set({ key: BACKUP_KEY, value: String(value) })
  backup.value = value
}
// turning backups on goes through the modal explaining them, turning them off doesn't
function onBackupChange(value: boolean | 'indeterminate') {
  if (value === true) explainingBackup.value = true
  else void setBackup(false)
}

// the menu shows a sample amount under each option, because a locale tag alone doesn't tell the user what it looks like
function sample(locale: string) {
  return (
    main.value &&
    formatMoney(1234.56, main.value.currency, main.value.decimals, locale)
  )
}

const numberLocaleItems = computed(() =>
  (['default', ...NUMBER_LOCALES] as const).map((locale) => ({
    value: locale,
    label:
      locale === 'default'
        ? t('components.settingsPreferences.defaultNumberLocale')
        : locale,
    description: sample(
      locale === 'default' ? localeProperties.value.language! : locale,
    ),
  })),
)

const numberLocale = computed({
  get: () => preferences.value.numberLocale,
  set: (locale) => setPreferences({ numberLocale: locale }),
})
</script>
<template>
  <div class="flex w-full flex-col items-center">
    <div class="my-6 flex w-full items-center gap-2 text-center">
      <div class="border-accented grow border-t"></div>
      <span>{{ $t('components.settingsPreferences.preferences') }}</span>
      <div class="border-accented grow border-t"></div>
    </div>

    <UCheckbox
      size="xl"
      v-model="hideAmounts"
      class="mb-2 ml-4 w-full"
      :label="$t('components.settingsPreferences.hideAmounts')"
    />
    <UCheckbox
      v-if="platform"
      size="xl"
      :model-value="backup!"
      class="mb-2 ml-4 w-full"
      :label="$t(`components.settingsPreferences.backup.${platform}`)"
      @update:model-value="onBackupChange"
    />
    <SettingsBackupModal
      v-if="platform"
      v-model:open="explainingBackup"
      :platform="platform"
      @confirm="setBackup(true)"
    />
    <MenuSelect
      v-model="numberLocale"
      :items="numberLocaleItems"
      :title="$t('components.settingsPreferences.numberLocale')"
    >
      <UButton
        :label="$t('components.settingsPreferences.numberLocale')"
        color="neutral"
        variant="soft"
        icon="material-symbols:tag-rounded"
        class="self-start"
      />
    </MenuSelect>
  </div>
</template>
