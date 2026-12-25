<script setup lang="ts">
import type { KeptGrant, KnownUser } from '~/db/schema'
import type { PeerCheck } from '~/lib/session'

defineProps<{
  /**
   * Grants the owner issued on the wallet, with the latest known-users entry of each grantee
   */
  issued: { grant: KeptGrant; peer: KnownUser }[]
  /**
   * Result of checking each peer's keys, by known-users entry id
   */
  checks: Map<string, PeerCheck>
  disabled?: boolean
  /**
   * User whose checkbox can't change, such as the known user being forgotten or the one we share with again
   */
  locked?: string
}>()

/**
 * Whether each issued grant keeps access through the rotation, by grant id
 */
const keep = defineModel<Record<string, boolean>>('keep', { required: true })

const { levelOf } = useAccessLevels()
</script>
<template>
  <ul class="flex flex-col gap-2">
    <li v-for="{ grant, peer } of issued" :key="grant.id">
      <ShareKnownUser :peer="peer" :check="checks.get(peer.id)">
        <TapTooltip arrow :text="levelOf(grant).label">
          <span class="flex w-13 items-center justify-center">
            <UIcon :name="levelOf(grant).icon" class="size-5" />
          </span>
        </TapTooltip>
        <!-- the whole cell toggles the checkbox, like the buttons at the end of other rows -->
        <label class="flex w-13 items-center justify-center rounded-e-md">
          <UCheckbox
            v-model="keep[grant.id]"
            size="xl"
            :disabled="disabled || grant.userId === locked"
          />
        </label>
      </ShareKnownUser>
    </li>
  </ul>
</template>
