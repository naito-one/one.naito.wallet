<script setup lang="ts">
import { DateTime } from 'luxon'
import { lockedSession, session } from '~/lib/session'
import { MONTHLY_PRICE } from '~/lib/shared'
import { subscription } from '~/lib/subscription'

const localePath = useLocalePath()
const { t, localeProperties } = useI18n()
const numberLocale = useNumberLocale()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'), { replace: true })
}

const status = computed(() => {
  if (!subscription.value) {
    return null
  }

  if (subscription.value.lifetime) {
    return {
      icon: 'material-symbols:favorite-outline-rounded',
      color: 'primary' as const,
      label: t('pages.subscription.status.lifetime'),
    }
  }
  if (!subscription.value.paidUntil) {
    return {
      icon: 'material-symbols:sim-card-outline-rounded',
      color: 'neutral' as const,
      label: t('pages.subscription.status.never'),
    }
  }

  const paidUntil = new Date(subscription.value.paidUntil)

  if (paidUntil.getTime() > Date.now()) {
    const until =
      DateTime.fromJSDate(paidUntil, { zone: 'utc' }).toRelative({
        locale: localeProperties.value.language,
      }) ?? t('general.unknown')
    return {
      icon: 'material-symbols:check-circle-outline-rounded',
      color: 'success' as const,
      label: t('pages.subscription.status.expiresIn', { until }),
    }
  }

  return {
    icon: subscription.value.active
      ? 'material-symbols:warning-outline-rounded'
      : 'material-symbols:cloud-off-outline-rounded',
    color: subscription.value.active
      ? ('warning' as const)
      : ('error' as const),
    label: t('pages.subscription.status.expiredOn', {
      date: paidUntil.toLocaleDateString(localeProperties.value.language),
    }),
  }
})

const makeDepositLabel = useMakeDepositLabel()

const priceFormatted = computed(() =>
  (MONTHLY_PRICE / 100).toLocaleString(numberLocale.value, {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 0,
  }),
)

const makingDeposit = ref(false)
</script>
<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <h2 class="text-center text-2xl">
      {{ $t('pages.subscription.subscription') }}
    </h2>
    <h3 class="text-muted mt-2 text-center text-lg">
      {{ $t('pages.subscription.description') }}
    </h3>
    <!-- TODO: actual skeleton -->
    <USkeleton v-if="!status" class="mx-auto mt-2 h-6 w-48" />
    <template v-else>
      <h4 class="mt-6 text-center">
        {{ t('pages.subscription.status.title') }}
      </h4>
      <UBadge
        :icon="status.icon"
        :color="status.color"
        :label="status.label"
        variant="soft"
        size="xl"
        class="mt-1 rounded-full px-3 py-1.5"
        :ui="{ leadingIcon: 'size-4' }"
      />

      <section
        v-if="!subscription!.lifetime"
        class="border-accented dark:bg-elevated mt-6 w-full max-w-sm rounded-xl border p-6 xl:mt-12"
      >
        <h4 class="mb-1 text-2xl font-medium">
          {{ t('pages.subscription.offer.tagline') }}
        </h4>
        <p class="text-muted mb-3">
          {{ t('pages.subscription.offer.description') }}
        </p>
        <p>
          <span class="text-highlighted text-4xl font-bold">{{
            priceFormatted
          }}</span
          ><span class="text-muted text-2xl">{{
            t('pages.subscription.offer.perMonth')
          }}</span>
        </p>
        <div class="border-accented my-6 w-full border-t"></div>
        <ul class="flex flex-col gap-1.5">
          <li class="text-muted flex items-center gap-1.5">
            <UIcon
              name="material-symbols:account-balance-wallet-outline"
            /><span>{{ t('pages.subscription.offer.freeFeatures') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:domino-mask-outline"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.zeroTrust') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:encrypted-outline-rounded"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.e2ee') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:sync-alt-rounded"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.sync') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:share-outline"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.share') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:database-outline"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.storage') }}</span
            ><IconLink
              :label="t('pages.subscription.offer.storageDetails')"
              class="flex size-6 items-center justify-center"
              to="#"
              ><UIcon name="material-symbols:info-outline-rounded"
            /></IconLink>
          </li>
        </ul>
        <UButton
          variant="soft"
          block
          class="mt-6"
          @click="makingDeposit = true"
          >{{ makeDepositLabel }}</UButton
        >
      </section>
    </template>
  </div>
  <DepositModal v-model:open="makingDeposit" />
  <DepositResult />
</template>
