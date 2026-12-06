<script setup lang="ts">
import { naitoOne } from '~/lib/naitoOne'
import { buildStore } from '~/lib/store'

defineProps<{
  /**
   * Price of one period, formatted with its currency. Undefined while it loads
   */
  amount?: string
  /**
   * Shown right after the price, such as "/month"
   */
  period?: string
  /**
   * How often the plan renews, shown below the price, such as "Every 3 months"
   */
  recurrence?: string
  freeFeatures?: boolean
  tagLine?: string
}>()
</script>
<template>
  <section
    class="border-accented dark:bg-elevated w-full max-w-sm rounded-xl border p-6 text-start"
  >
    <h4 v-if="tagLine" class="mb-1 text-2xl font-medium">
      {{ tagLine }}
    </h4>
    <p>
      <USkeleton v-if="!amount" class="inline-block h-9 w-28" />
      <span v-else class="text-highlighted text-4xl font-bold">{{
        amount
      }}</span
      ><span class="text-muted text-2xl">{{ period }}</span>
    </p>

    <p class="text-dimmed text-sm">
      <span v-if="recurrence" class="text-muted">{{ recurrence }},</span>
      {{ $t('components.subscriptionOffer.note') }}
    </p>
    <div class="border-accented my-6 w-full border-t"></div>
    <ul class="flex flex-col gap-1.5">
      <li v-if="freeFeatures" class="text-muted flex items-center gap-1.5">
        <UIcon name="material-symbols:account-balance-wallet-outline" /><span>{{
          $t('components.subscriptionOffer.freeFeatures')
        }}</span>
      </li>
      <li class="flex items-center gap-1.5">
        <UIcon
          name="material-symbols:domino-mask-outline"
          class="wallet-primary"
        /><span>{{ $t('components.subscriptionOffer.zeroTrust') }}</span>
      </li>
      <li class="flex items-center gap-1.5">
        <UIcon
          name="material-symbols:encrypted-outline-rounded"
          class="wallet-primary"
        /><span>{{ $t('components.subscriptionOffer.e2ee') }}</span>
      </li>
      <li class="flex items-center gap-1.5">
        <UIcon
          name="material-symbols:sync-alt-rounded"
          class="wallet-primary"
        /><span>{{ $t('components.subscriptionOffer.sync') }}</span>
      </li>
      <li class="flex items-center gap-1.5">
        <UIcon
          name="material-symbols:share-outline"
          class="wallet-primary"
        /><span>{{ $t('components.subscriptionOffer.share') }}</span>
      </li>
      <li class="flex items-center gap-1.5">
        <UIcon
          name="material-symbols:database-outline"
          class="wallet-primary"
        /><span>{{ $t('components.subscriptionOffer.storage') }}</span
        ><!-- the page it opens shows the web price beside the store's, which the stores forbid -->
        <IconLink
          v-if="!buildStore"
          :label="$t('components.subscriptionOffer.storageDetails')"
          class="flex size-6 items-center justify-center"
          :to="naitoOne.storageLimit"
          target="_blank"
          ><UIcon name="material-symbols:info-outline-rounded"
        /></IconLink>
      </li>
    </ul>
    <slot />
  </section>
</template>
