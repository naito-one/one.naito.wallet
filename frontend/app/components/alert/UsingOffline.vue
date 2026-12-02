<script setup lang="ts">
import { lockedSession, session } from '~/lib/session'
import { MONTHLY_PRICE } from '~/lib/shared'

const numberLocale = useNumberLocale()

// a locked session is unlocked in place by layouts/default.vue
const usingOffline = !session.value && !lockedSession.value
const dismissed = ref(false)

const priceFormatted = computed(() =>
  (MONTHLY_PRICE / 100).toLocaleString(numberLocale.value, {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 0,
  }),
)
</script>
<template>
  <UAlert
    v-if="usingOffline && !dismissed"
    :title="$t('components.alertUsingOffline.title')"
    color="neutral"
    variant="soft"
    icon="material-symbols:info-outline-rounded"
    close
    @update:open="dismissed = true"
    :actions="[
      {
        label: $t('components.alertUsingOffline.createAccount'),
        to: $localePath('/signup'),
        color: 'neutral',
        size: 'md',
        block: true,
      },
    ]"
  >
    <template #description>
      <i18n-t keypath="components.alertUsingOffline.base" tag="span">
        <template v-slot:forever>
          <NaitoOneLink
            page="commitments"
            :tooltip="$t('components.alertUsingOffline.foreverTooltip')"
            >{{ $t('components.alertUsingOffline.forever') }}</NaitoOneLink
          >
        </template>

        <template v-slot:price>
          {{ priceFormatted }}{{ $t('pages.subscription.offer.perMonth') }}
        </template>
      </i18n-t>
    </template>
  </UAlert>
</template>
