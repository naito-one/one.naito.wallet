<script setup lang="ts">
import type { KnownUser } from '~/db/schema'
import { PeerCheck } from '~/lib/session'

const props = defineProps<{
  peer: KnownUser
  /**
   * Result of checking the peer's keys. Undefined while the check runs
   */
  check: PeerCheck | undefined
}>()

defineSlots<{
  /**
   * Buttons at the end of the row, such as one that forgets the user
   */
  default?: () => unknown
}>()

const { t, localeProperties } = useI18n()

// every known user registers it, and we point at the first one on screen
useTip('known-user-version', () => [
  {
    target: 'known-user-version',
    title: t('components.shareKnownUser.versionTip.title'),
    body: t('components.shareKnownUser.versionTip.body'),
    link: 'knownUsers',
  },
])

/**
 * Warning shown on a peer whose identity isn't confirmed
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
    :class="`${note?.color ?? 'bg-elevated'} relative overflow-hidden rounded-md text-base`"
  >
    <!-- stripes -->
    <div v-if="note" class="stripes absolute top-0 left-0 h-full w-full"></div>
    <div class="relative z-10 flex items-center gap-1">
      <TapTooltip arrow :text="$t('components.shareKnownUser.nicknameTooltip')">
        <span class="grow truncate rounded-s-md p-4">{{ peer.nickname }}</span>
      </TapTooltip>

      <div class="flex flex-col items-center gap-0.5">
        <TapTooltip
          arrow
          :text="$t('components.shareKnownUser.versionTooltip')"
        >
          <UBadge
            size="sm"
            color="neutral"
            variant="solid"
            data-tip="known-user-version"
            :label="
              $t('components.shareKnownUser.version', { version: peer.version })
            "
          />
        </TapTooltip>
        <TapTooltip arrow :text="$t('components.shareKnownUser.dateTooltip')">
          <UBadge
            :class="$slots.default ? '' : 'me-4'"
            size="sm"
            color="neutral"
            variant="solid"
            :label="
              peer.verifiedAt.toLocaleDateString(localeProperties.language)
            "
          />
        </TapTooltip>
      </div>

      <!-- the buttons touch each other, and each one is as tall as the row -->
      <div v-if="$slots.default" class="flex self-stretch">
        <slot />
      </div>
    </div>

    <div v-if="note" class="relative z-10 p-4 pt-0">
      <UIcon :name="note.icon" class="me-2 align-[-0.125em]" />
      <span>{{ note.text }}</span>
    </div>
  </div>
</template>
