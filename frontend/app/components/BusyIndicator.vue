<script setup lang="ts">
const { $sync } = useNuxtApp()
const { t } = useI18n()

// a touch screen has no hover, so tapping the icon opens the tooltip
const open = ref(false)

const state = computed(() => {
  const status = $sync.status
  if (status.failed) {
    return {
      icon: 'material-symbols:report-outline-rounded',
      class: 'text-error',
      label: t('components.busyIndicator.failed'),
    }
  }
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
  <UTooltip
    v-model:open="open"
    arrow
    :text="state.label"
    disable-closing-trigger
  >
    <!-- the tooltip anchors to the span, because the box of a spinning icon grows and shrinks as it turns -->
    <span class="flex" @click="open = true">
      <UIcon
        :name="state.icon"
        :class="state.class"
        :aria-label="state.label"
        role="img"
        class="size-5"
      />
    </span>
  </UTooltip>
</template>
