<script setup lang="ts">
import { loggedOut, session } from '~/lib/session'
import { buildStore } from '~/lib/store'
import { deletionDate, subscription } from '~/lib/subscription'
import { dismissSyncReminder, syncReminderDue } from '~/lib/syncReminder'

const { t, localeProperties } = useI18n()
const naitoOne = useNaitoOne()
const localePath = useLocalePath()
const route = useRoute()
const { $sync } = useNuxtApp()
const { demos } = useDemoWallets()

function onClose() {
  if (notice.value && 'syncReminder' in notice.value) {
    dismissSyncReminder()
  } else {
    dismissed.value = true
  }
}

function formatDate(date: Date) {
  return date.toLocaleDateString(localeProperties.value.language)
}

const dismissed = ref(false)

/**
 * Names of the wallets the last export couldn't complete. Null until an export succeeds
 */
const exportIncomplete = ref<string[] | null>(null)
// a failed export leaves the reminder open, so the user can try again
watch(exportIncomplete, (incomplete) => {
  if (incomplete) {
    dismissSyncReminder()
  }
})

/**
 * Notice to show. Null when there is nothing to warn about
 */
const notice = computed(() => {
  // made-up data is the first thing to know about a wallet
  const walletId = route.params.walletId
  // on a wallet's page, we wait to know whether it is a demo, so another notice doesn't show first
  if (typeof walletId === 'string' && !demos.value) {
    return null
  }
  if (demos.value?.some((demo) => demo.walletId === walletId)) {
    return {
      title: t('components.alertSubscription.demo.title'),
      description: t('components.alertSubscription.demo.description'),
      icon: 'material-symbols:info-outline-rounded',
      color: 'info' as const,
    }
  }
  // without an account, the device holds the only copy of its data
  if (loggedOut.value) {
    if (!syncReminderDue()) {
      return null
    }
    return {
      title: t('components.alertSubscription.syncReminder.title'),
      description: t('components.alertSubscription.syncReminder.description'),
      icon: 'material-symbols:cloud-off-outline-rounded',
      color: 'warning' as const,
      closable: true,
      syncReminder: true,
    }
  }
  const value = subscription.value
  if (!value) {
    return null
  }
  // the store apps sell a subscription from the store rather than time
  const addTime = {
    label: buildStore
      ? t('components.alertSubscription.subscribe')
      : t('pages.subscription.offer.addTime'),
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
  if (!value.active && !value.paidUntil) {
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
        to: naitoOne('support'),
        target: '_blank',
      },
    }
  }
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
  // the paid time is over, but the account still syncs. store time has no grace period, so this is the grace period of web time
  if (!dismissed.value && !value.paid && value.active) {
    return {
      title: t('components.alertSubscription.grace.title'),
      description: t('components.alertSubscription.grace.description', {
        date: formatDate(new Date(value.activeUntil!)),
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
    :ui="
      'syncReminder' in notice
        ? { icon: 'size-6', actions: 'flex-wrap' }
        : {
            icon: 'size-6',
            root: 'sm:items-center',
            wrapper:
              'sm:grid sm:grid-cols-[1fr_auto] sm:gap-x-4 sm:items-center',
            title: 'sm:col-start-1',
            description: 'sm:col-start-1',
            actions:
              'sm:col-start-2 sm:row-start-1 sm:row-span-2 sm:mt-0 sm:items-center',
          }
    "
    :close="'closable' in notice"
    @update:open="onClose"
    :actions="
      'action' in notice && notice.action
        ? [{ ...notice.action, color: notice.color, size: 'md' }]
        : []
    "
  >
    <template v-if="'syncReminder' in notice" #actions>
      <WalletExportAll
        v-model:incomplete="exportIncomplete"
        :label="$t('components.alertSubscription.syncReminder.export')"
        :color="notice.color"
        size="md"
      />
      <UButton
        :label="$t('components.alertUsingOffline.createAccount')"
        to="/signup"
        :color="notice.color"
        variant="outline"
        size="md"
        @click="dismissSyncReminder"
      />
    </template>
  </UAlert>
</template>
