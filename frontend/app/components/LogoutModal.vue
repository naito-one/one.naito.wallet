<script setup lang="ts">
const { open, busy, pending, revoked, rotating, onConfirm } = useLogout()
useModalHistory(open)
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
        <div class="mt-3 flex justify-end gap-2">
          <UButton color="neutral" block variant="soft" @click="open = false">
            {{ $t('general.cancel') }}
          </UButton>
          <UButton color="error" block :loading="busy" @click="onConfirm">
            {{ $t('general.logout') }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
