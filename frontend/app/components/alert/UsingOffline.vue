<script setup lang="ts">
import { lockedSession, session } from '~/lib/session'

// a locked session is unlocked in place, see layouts/default.vue
const usingOffline = !session.value && !lockedSession.value
const dismissed = ref(false)
</script>
<template>
  <UAlert
    v-if="usingOffline && !dismissed"
    :title="$t('components.alertUsingOffline.title')"
    color="neutral"
    variant="soft"
    close
    @update:open="dismissed = true"
  >
    <template #description>
      <i18n-t keypath="components.alertUsingOffline.base" tag="span">
        <template v-slot:source>
          <UTooltip
            arrow
            :text="$t('components.alertUsingOffline.sourceTooltip')"
          >
            <ULink
              class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
              ><UIcon name="material-symbols:open-in-new-rounded" />
              {{ $t('components.alertUsingOffline.source') }}</ULink
            >
          </UTooltip>
        </template>
        <template v-slot:account>
          <UTooltip
            arrow
            :text="$t('components.alertUsingOffline.accountTooltip')"
          >
            <ULink
              class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
              ><UIcon name="material-symbols:open-in-new-rounded" />
              {{ $t('components.alertUsingOffline.account') }}</ULink
            >
          </UTooltip>
        </template>
      </i18n-t>
    </template>
  </UAlert>
</template>
