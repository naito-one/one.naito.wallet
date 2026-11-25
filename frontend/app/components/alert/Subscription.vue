<script setup lang="ts">
import { GRACE_PERIOD } from '~/lib/shared'
import { subscription } from '~/lib/subscription'

const { t, localeProperties } = useI18n()
const localePath = useLocalePath()

function formatDate(date: Date) {
  return date.toLocaleDateString(localeProperties.value.language)
}

const dismissed = ref(false)

/**
 * The notice for an account that can't sync, or soon won't. Null for an active or lifetime account, and without a session
 */
const notice = computed(() => {
  const value = subscription.value
  if (dismissed.value || !value || value.lifetime) {
    return null
  }
  if (!value.paidUntil) {
    return {
      title: t('components.alertSubscription.neverPaid.title'),
      description: t('components.alertSubscription.neverPaid.description'),
      icon: 'material-symbols:sim-card-outline-rounded',
      color: 'info' as const,
      action: t('pages.subscription.offer.addTime'),
    }
  }
  const paidUntil = new Date(value.paidUntil)
  if (!value.active) {
    return {
      title: t('components.alertSubscription.expired.title', {
        date: formatDate(paidUntil),
      }),
      description: t('components.alertSubscription.expired.description'),
      icon: 'material-symbols:cloud-off-outline-rounded',
      color: 'error' as const,
      action: t('pages.subscription.offer.addTime'),
    }
  }
  if (paidUntil.getTime() <= Date.now()) {
    return {
      title: t('components.alertSubscription.grace.title'),
      description: t('components.alertSubscription.grace.description', {
        date: formatDate(new Date(paidUntil.getTime() + GRACE_PERIOD)),
      }),
      icon: 'material-symbols:warning-outline-rounded',
      color: 'warning' as const,
      action: t('pages.subscription.offer.addTime'),
    }
  }
  return null
})
</script>
<template>
  <UAlert
    v-if="notice"
    :title="notice.title"
    :description="notice.description"
    :icon="notice.icon"
    :color="notice.color"
    variant="soft"
    :ui="{
      icon: 'size-6',
      root: 'sm:items-center',
      wrapper: 'sm:grid sm:grid-cols-[1fr_auto] sm:gap-x-4 sm:items-center',
      title: 'sm:col-start-1',
      description: 'sm:col-start-1',
      actions:
        'sm:col-start-2 sm:row-start-1 sm:row-span-2 sm:mt-0 sm:items-center',
    }"
    :close="subscription?.active"
    @update:open="dismissed = true"
    :actions="[
      {
        label: notice.action,
        to: localePath('/subscription'),
        color: notice.color,
        size: 'md',
      },
    ]"
  />
</template>
