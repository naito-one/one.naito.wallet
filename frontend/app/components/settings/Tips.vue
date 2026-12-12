<script setup lang="ts">
import { closeTip, showAllTipsAgain, TIPS_OFF, turnTipsOn } from '~/lib/tips'

const { t } = useI18n()
const toast = useToast()
const failed = useErrorToast()

const { seen } = useSeenTips()
const on = computed(() => !seen.value.has(TIPS_OFF))

function setOn(value: boolean) {
  ;(value ? turnTipsOn() : closeTip(TIPS_OFF)).catch((e) =>
    failed(t('components.settingsTips.failed'), e),
  )
}

async function showAgain() {
  try {
    await showAllTipsAgain()
    toast.add({
      title: t('components.settingsTips.shownAgain'),
      color: 'success',
      icon: 'material-symbols:check-circle-outline-rounded',
    })
  } catch (e) {
    failed(t('components.settingsTips.failed'), e)
  }
}
</script>

<template>
  <section class="w-full">
    <h2 class="text-center text-2xl">
      {{ $t('components.settingsTips.title') }}
    </h2>
    <div class="mt-6 flex flex-col items-center gap-4">
      <USwitch
        :model-value="on"
        :label="$t('components.settingsTips.show')"
        @update:model-value="setOn"
      />
      <UButton color="neutral" variant="outline" @click="showAgain">
        {{ $t('components.settingsTips.showAgain') }}
      </UButton>
    </div>
  </section>
</template>
