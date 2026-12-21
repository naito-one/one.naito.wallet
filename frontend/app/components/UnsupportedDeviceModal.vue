<script setup lang="ts">
import { tryOpening, unsupported } from '~/db/support'
import { appOrigin } from '~/lib/origins'

/**
 * Native side in `FirefoxPlugin.java`, in the Android app only
 */
interface FirefoxPlugin {
  open(options: { url: string }): Promise<void>
}

const { t } = useI18n()

const native = import.meta.native

// a phone's default browser is usually Chrome, whose renderer runs 32-bit like the WebView's
async function openWebApp() {
  const { registerPlugin } = await import('@capacitor/core')
  await registerPlugin<FirefoxPlugin>('Firefox').open({ url: appOrigin() })
}

const open = computed(() => unsupported.value !== undefined)

/**
 * Why the modal is open. Keeps its value while the modal closes, so the text doesn't change during the animation
 */
const reason = ref(unsupported.value)
watch(unsupported, (value) => {
  if (value !== undefined) {
    reason.value = value
  }
})

function title() {
  if (reason.value === 'crashed') {
    return t('components.unsupportedDeviceModal.crashedTitle')
  }
  return t('components.unsupportedDeviceModal.warningTitle')
}

function description() {
  if (reason.value === 'crashed') {
    return t('components.unsupportedDeviceModal.crashedDescription')
  }
  return t('components.unsupportedDeviceModal.warningDescription')
}

function action() {
  if (reason.value === 'crashed') {
    return t('components.unsupportedDeviceModal.tryAgain')
  }
  return t('components.unsupportedDeviceModal.tryAnyway')
}
</script>
<template>
  <!-- not dismissable: the app can't show anything without its database -->
  <UModal :open="open" :title="title()" :dismissible="false" :close="false">
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ description() }}</p>
        <p>{{ $t('components.unsupportedDeviceModal.firefox') }}</p>
        <!-- the web app is this page in the browser. of the apps, only Android's can show this modal, since every iPhone runs 64-bit -->
        <UButton
          v-if="native"
          block
          class="mt-3"
          icon="material-symbols:open-in-new-rounded"
          @click="openWebApp"
        >
          {{ $t('components.unsupportedDeviceModal.openWebApp') }}
        </UButton>
        <UButton
          block
          :class="native ? undefined : 'mt-3'"
          color="neutral"
          variant="outline"
          @click="tryOpening"
        >
          {{ action() }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
