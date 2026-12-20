<script setup lang="ts">
import { automationVersion } from '~/lib/paymentFiles'

/**
 * iCloud link to the shared Shortcuts automation, with the Wallet trigger and the Add payment action filled in. Created on an iPhone, by sharing that automation. Empty until then, and the steps show instead
 */
// iOS 26 and earlier can't import an automation, only a shortcut
const AUTOMATION_LINK: string = ''

/**
 * The iOS version, null until we know the phone can run the automation
 */
const ios = ref<number | null>(null)
onMounted(async () => {
  ios.value = await automationVersion()
})
const linked = computed(
  () => AUTOMATION_LINK !== '' && ios.value !== null && ios.value >= 27,
)

// true while the steps to create the automation by hand are open
const steps = ref(false)
useModalHistory(steps)
</script>

<template>
  <section v-if="ios !== null" class="w-full">
    <h2 class="text-center text-2xl">
      {{ $t('components.settingsApplePay.title') }}
    </h2>
    <p class="text-muted mt-2 text-center">
      {{ $t('components.settingsApplePay.description') }}
      <NaitoOneLink page="applePay">{{ $t('general.learnMore') }}</NaitoOneLink>
    </p>
    <UButton
      class="mt-6"
      block
      icon="material-symbols:contactless-outline-rounded"
      color="secondary"
      v-bind="linked ? { to: AUTOMATION_LINK, target: '_blank' } : {}"
      @click="steps = !linked"
    >
      {{ $t('components.settingsApplePay.add') }}
    </UButton>
    <p v-if="linked" class="text-muted mt-2 text-sm">
      {{ $t('components.settingsApplePay.turnOn') }}
    </p>

    <UModal v-model:open="steps" :title="$t('components.settingsApplePay.add')">
      <template #body>
        <ol class="list-decimal space-y-1 ps-6">
          <li>{{ $t('components.settingsApplePay.steps.trigger') }}</li>
          <li>{{ $t('components.settingsApplePay.steps.cards') }}</li>
          <li>{{ $t('components.settingsApplePay.steps.action') }}</li>
          <li>{{ $t('components.settingsApplePay.steps.fields') }}</li>
        </ol>
        <UButton
          class="mt-6"
          block
          color="secondary"
          to="shortcuts://"
          target="_blank"
        >
          {{ $t('components.settingsApplePay.open') }}
        </UButton>
      </template>
    </UModal>
  </section>
</template>
