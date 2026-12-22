<script setup lang="ts">
import { crashed, tryOpening } from '~/db/support'
import { appOrigin } from '~/lib/origins'

/**
 * Native side in `FirefoxPlugin.java`, in the Android app only
 */
interface FirefoxPlugin {
  open(options: { url: string }): Promise<void>
}

const native = import.meta.native

// a phone's default browser is usually Chrome, whose renderer runs 32-bit like the WebView's
async function openWebApp() {
  const { registerPlugin } = await import('@capacitor/core')
  await registerPlugin<FirefoxPlugin>('Firefox').open({ url: appOrigin() })
}
</script>
<template>
  <!-- not dismissable: the app can't show anything without its database -->
  <UModal
    :open="crashed"
    :title="$t('components.unsupportedDeviceModal.title')"
    :dismissible="false"
    :close="false"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ $t('components.unsupportedDeviceModal.description') }}</p>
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
          {{ $t('components.unsupportedDeviceModal.tryAgain') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
