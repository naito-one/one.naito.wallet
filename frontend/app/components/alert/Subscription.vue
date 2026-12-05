<script setup lang="ts">
import { naitoOne } from '~/lib/naitoOne'
import { GRACE_PERIOD } from '~/lib/shared'
import { session } from '~/lib/session'
import { buildStore } from '~/lib/store'
import { deletionDate, subscription } from '~/lib/subscription'

const { t, localeProperties } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { $sync } = useNuxtApp()

function formatDate(date: Date) {
  return date.toLocaleDateString(localeProperties.value.language)
}

const dismissed = ref(false)

/**
 * The notice for an account that can't upload, or soon won't. A missing subscription means no session, so nothing to upload. Null for an account that uploads with nothing to warn about
 */
const notice = computed(() => {
  const value = subscription.value
  if (!value) {
    return null
  }
  // the store apps can't point to any other way to pay. their paywall takes over once the account can't read its data
  const addTime = buildStore
    ? undefined
    : {
        label: t('pages.subscription.offer.addTime'),
        to: localePath('/subscription'),
      }
  // support opened a read window for this account, so its notice overrides every other
  if (!value.active && value.readable && value.readableUntil) {
    return {
      title: t('components.alertSubscription.readWindow.title'),
      description: t('components.alertSubscription.readWindow.description', {
        date: formatDate(new Date(value.readableUntil)),
      }),
      icon: 'material-symbols:cloud-download-outline-rounded',
      color: 'warning' as const,
      action: addTime,
    }
  }
  if (!value.lifetime && !value.paidUntil) {
    return {
      title: t('components.alertSubscription.neverPaid.title'),
      description: t('components.alertSubscription.neverPaid.description', {
        date: formatDate(deletionDate.value!),
      }),
      icon: 'material-symbols:sim-card-outline-rounded',
      color: 'info' as const,
      action: addTime,
    }
  }
  if (value.paidUntil && !value.active) {
    return {
      title: t('components.alertSubscription.expired.title', {
        date: formatDate(new Date(value.paidUntil)),
      }),
      description: t('components.alertSubscription.expired.description', {
        date: formatDate(deletionDate.value!),
      }),
      icon: 'material-symbols:cloud-off-outline-rounded',
      color: 'error' as const,
      action: addTime,
    }
  }
  const storageFull = $sync.status.storageFull
  const userId = session.value?.userId
  if (userId && Object.values(storageFull).includes(userId)) {
    return {
      title: t('components.alertSubscription.storageFull.title'),
      description: t('components.alertSubscription.storageFull.description'),
      icon: 'material-symbols:database-outline',
      color: 'warning' as const,
      action: {
        label: t('components.alertSubscription.storageFull.action'),
        to: naitoOne.support,
        target: '_blank',
      },
    }
  }
  const walletId = route.params.walletId
  if (typeof walletId === 'string' && walletId in storageFull) {
    return {
      title: t('components.alertSubscription.ownerStorageFull.title'),
      description: t(
        'components.alertSubscription.ownerStorageFull.description',
      ),
      icon: 'material-symbols:database-outline',
      color: 'warning' as const,
    }
  }
  const paidUntil = value.paidUntil ? new Date(value.paidUntil) : null
  // store time has no grace period, and the stores remind the user themselves
  if (
    !dismissed.value &&
    !value.lifetime &&
    !value.store &&
    paidUntil &&
    paidUntil.getTime() <= Date.now()
  ) {
    return {
      title: t('components.alertSubscription.grace.title'),
      description: t('components.alertSubscription.grace.description', {
        date: formatDate(new Date(paidUntil.getTime() + GRACE_PERIOD)),
      }),
      icon: 'material-symbols:warning-outline-rounded',
      color: 'warning' as const,
      action: addTime,
      closable: true,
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
    :close="'closable' in notice"
    @update:open="dismissed = true"
    :actions="
      'action' in notice && notice.action
        ? [{ ...notice.action, color: notice.color, size: 'md' }]
        : []
    "
  />
</template>
