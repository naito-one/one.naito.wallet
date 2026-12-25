<script setup lang="ts">
import { buildStore } from '~/lib/store'
import { deletionDate } from '~/lib/subscription'

const { open, busy, pending, revoked, rotating, onConfirm } = useLogout()
useModalHistory(open)

const { localeProperties } = useI18n()
const switchingOffline = ref(false)

function onSwitchOffline() {
  open.value = false
  switchingOffline.value = true
}
</script>
<template>
  <UModal v-model:open="open" :title="$t('components.logoutModal.title')">
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ $t('components.logoutModal.warning') }}</p>
        <p v-if="rotating">{{ $t('components.logoutModal.rotating') }}</p>
        <p v-if="pending > 0">
          {{ $t('components.logoutModal.pending', pending) }}
        </p>
        <p v-if="revoked > 0">
          {{ $t('components.logoutModal.revoked', revoked) }}
        </p>
        <SubscriptionOfflineAlert
          v-if="deletionDate && !buildStore"
          :description="
            $t('components.logoutModal.deletion', {
              date: deletionDate.toLocaleDateString(localeProperties.language),
            })
          "
          :disabled="busy"
          @switch="onSwitchOffline"
        />
        <div class="mt-3 flex justify-end gap-2">
          <UButton color="neutral" block variant="subtle" @click="open = false">
            {{ $t('general.cancel') }}
          </UButton>
          <UButton color="error" block :loading="busy" @click="onConfirm">
            {{ $t('general.logout') }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
  <SubscriptionOfflineModal v-model:open="switchingOffline" />
</template>
