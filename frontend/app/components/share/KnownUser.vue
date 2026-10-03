<script setup lang="ts">
import type { KnownUser } from '~/db/schema'

defineProps<{
  r: { peer: KnownUser; reverified: boolean | undefined }
  canForget: boolean
}>()
defineEmits<(e: 'forget') => void>()

const { localeProperties } = useI18n()
</script>
<template>
  <div
    :class="`${r.reverified === false ? 'bg-stale' : 'bg-elevated'} relative overflow-hidden rounded-md`"
  >
    <div
      v-if="r.reverified === false"
      class="stripes absolute top-0 left-0 h-full w-full"
    ></div>
    <div class="relative z-10 flex items-center gap-1">
      <UTooltip arrow :text="$t('components.shareKnownUser.nicknameTooltip')">
        <span class="grow truncate rounded-l-md p-4">{{
          r.peer.nickname
        }}</span>
      </UTooltip>

      <UTooltip arrow :text="$t('components.shareKnownUser.versionTooltip')">
        <UBadge
          size="lg"
          color="secondary"
          variant="solid"
          :label="`v${r.peer.version}`"
        />
      </UTooltip>
      <UTooltip arrow :text="$t('components.shareKnownUser.dateTooltip')">
        <UBadge
          :class="canForget ? '' : 'mr-4'"
          size="lg"
          color="secondary"
          variant="solid"
          :label="
            r.peer.verifiedAt.toLocaleDateString(localeProperties.language)
          "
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

    <div v-if="r.reverified === false" class="relative z-10 p-4 pt-0">
      <UIcon name="material-symbols:warning-outline-rounded" class="mr-2" />
      <span>{{ $t('components.shareKnownUser.stale') }}</span>
    </div>
  </div>
</template>
