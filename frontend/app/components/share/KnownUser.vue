<script setup lang="ts">
import type { KnownUser } from '~/db/schema'
import { PeerCheck } from '~/lib/session'

const props = defineProps<{
  peer: KnownUser
  /**
   * Where the peer stands against the keys the server publishes for them, or undefined while that is still being checked
   */
  check: PeerCheck | undefined
  canForget: boolean
}>()
defineEmits<(e: 'forget') => void>()

const { t, localeProperties } = useI18n()

/**
 * What the row of a peer whose identity isn't confirmed shows
 */
interface Note {
  text: string
  icon: string
  color: string
}

const note = computed<Note | null>(() => {
  if (props.check === PeerCheck.CHANGED) {
    return {
      text: t('components.shareKnownUser.stale'),
      icon: 'material-symbols:warning-outline-rounded',
      color: 'bg-problem',
    }
  }
  if (props.check === PeerCheck.UNREACHABLE) {
    return {
      text: t('components.shareKnownUser.unreachable'),
      icon: 'material-symbols:cloud-off-outline-rounded',
      color: 'bg-stale',
    }
  }
  return null
})
</script>
<template>
  <div
    :class="`${note?.color ?? 'bg-elevated'} relative overflow-hidden rounded-md`"
  >
    <!-- stripes -->
    <div v-if="note" class="stripes absolute top-0 left-0 h-full w-full"></div>
    <div class="relative z-10 flex items-center gap-1">
      <UTooltip arrow :text="$t('components.shareKnownUser.nicknameTooltip')">
        <span class="grow truncate rounded-l-md p-4">{{ peer.nickname }}</span>
      </UTooltip>

      <UTooltip arrow :text="$t('components.shareKnownUser.versionTooltip')">
        <UBadge
          size="lg"
          color="secondary"
          variant="solid"
          :label="`v${peer.version}`"
        />
      </UTooltip>
      <UTooltip arrow :text="$t('components.shareKnownUser.dateTooltip')">
        <UBadge
          :class="canForget ? '' : 'mr-4'"
          size="lg"
          color="secondary"
          variant="solid"
          :label="peer.verifiedAt.toLocaleDateString(localeProperties.language)"
        />
      </UTooltip>

      <UTooltip arrow v-if="canForget" :text="$t('general.forget')">
        <UButton
          color="neutral"
          variant="ghost"
          class="w-13 justify-center rounded-none rounded-r-md"
          @click="$emit('forget')"
        >
          <UIcon name="material-symbols:delete-outline-rounded" />
        </UButton>
      </UTooltip>
    </div>

    <div v-if="note" class="relative z-10 p-4 pt-0">
      <UIcon :name="note.icon" class="mr-2" />
      <span>{{ note.text }}</span>
    </div>
  </div>
</template>
