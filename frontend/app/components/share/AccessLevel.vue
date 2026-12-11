<script setup lang="ts">
import type { AccessLevel } from '~/lib/crypto/grant'

const props = defineProps<{
  disabled?: boolean
  /**
   * Show a spinner in place of the icon, while the level is being saved
   */
  loading?: boolean
  /**
   * Show only the icon of the level, with its name in a tooltip. Built like the icon buttons at the end of an entry, and as tall as the entry
   */
  iconOnly?: boolean
}>()

const level = defineModel<AccessLevel>({ required: true })

const { levels, levelOf } = useAccessLevels()

const current = computed(() => levelOf({ accessLevel: level.value }))

// one width for both levels, so changing the level doesn't move the row
const look = computed(() =>
  props.iconOnly
    ? {
        color: 'neutral' as const,
        variant: 'ghost' as const,
        trailingIcon: '',
        ui: {
          base: 'h-full rounded-none px-0',
          leading: 'inset-x-0 justify-center ps-0',
          leadingIcon: 'text-default',
          content: 'w-max',
        },
        class: 'w-13',
      }
    : { class: 'w-full sm:w-40' },
)
</script>

<template>
  <UTooltip arrow :text="current.label" :disabled="!iconOnly">
    <!-- the tooltip needs one element to attach to, and the select renders two -->
    <div class="flex shrink-0">
      <TouchSelect
        v-model="level"
        :items="levels"
        :disabled="disabled"
        :loading="loading"
        :leading-icon="current.icon"
        :aria-label="$t('components.shareAccessLevel.label')"
        v-bind="look"
      >
        <template v-if="iconOnly" #default>&#8203;</template>
      </TouchSelect>
    </div>
  </UTooltip>
</template>
