<script setup lang="ts">
import type { KnownUser, WalletGrant } from '~/db/schema'
import type { PeerCheck } from '~/lib/session'

defineProps<{
  /**
   * Grants the owner issued on the wallet, with the latest known-users entry of each grantee
   */
  issued: { grant: WalletGrant; peer: KnownUser }[]
  /**
   * Result of checking each peer's keys, by known-users entry id
   */
  checks: Map<string, PeerCheck>
  disabled?: boolean
}>()

/**
 * Whether each issued grant keeps access through the rotation, by grant id
 */
const keep = defineModel<Record<string, boolean>>('keep', { required: true })

const accessLevelLabel = useAccessLevelLabel()
</script>
<template>
  <ul class="flex flex-col gap-2">
    <li
      v-for="{ grant, peer } of issued"
      :key="grant.id"
      class="flex items-center gap-2"
    >
      <ShareKnownUser
        :peer="peer"
        :check="checks.get(peer.id)"
        :can-forget="false"
        class="grow"
      />
      <span>{{ accessLevelLabel(grant) }}</span>
      <UCheckbox v-model="keep[grant.id]" size="xl" :disabled="disabled" />
    </li>
  </ul>
</template>
