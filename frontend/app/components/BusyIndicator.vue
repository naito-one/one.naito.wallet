<script setup lang="ts">
const { $sync } = useNuxtApp()
const { t } = useI18n()

const state = computed(() => {
  const status = $sync.status
  if (status.busy) {
    return {
      icon: 'material-symbols:progress-activity',
      class: 'animate-spin',
      label: t('components.busyIndicator.busy'),
    }
  }
  if (status.offline || !status.syncing || status.sessionEnded) {
    return {
      icon: 'material-symbols:cloud-off-outline-rounded',
      label: t('components.busyIndicator.offline'),
    }
  }
  if (status.accountSuspended) {
    return {
      icon: 'material-symbols:cloud-off-outline-rounded',
      label: t('components.busyIndicator.suspended'),
    }
  }
  if (status.accountInactive) {
    return {
      icon: 'material-symbols:cloud-download-outline-rounded',
      label: t('components.busyIndicator.expired'),
    }
  }
  if (Object.keys(status.storageFull).length) {
    return {
      icon: 'material-symbols:cloud-download-outline-rounded',
      label: t('components.busyIndicator.storageFull'),
    }
  }
  return {
    icon: 'material-symbols:cloud-done-outline-rounded',
    label: t('components.busyIndicator.online'),
  }
})
</script>

<template>
  <UTooltip arrow :text="state.label">
    <UIcon
      :name="state.icon"
      :class="state.class"
      :aria-label="state.label"
      role="img"
      class="size-5"
    />
  </UTooltip>
</template>
