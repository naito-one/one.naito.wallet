<script setup lang="ts" generic="Multiple extends boolean = false">
import { type Label } from '~/db/schema'
import { LABEL_NAME_MAX } from '~/lib/labels'
import { nameColor } from '~/utils'

const props = defineProps<{
  labels: Pick<Label, 'id' | 'name' | 'color'>[]
  placeholder?: string
  /**
   * Creates a label of the typed name and returns its id. Without it, the picker can't create labels
   */
  create?: (name: string) => string
  /**
   * Whether several labels can be picked. The picker then stays open until the user is done
   */
  multiple?: Multiple
  /**
   * Title of the picker. Defaults to "Labels"
   */
  title?: string
  /**
   * Choices listed above the labels, such as creating a new one
   */
  choices?: { value: string; label: string }[]
}>()

const selected = defineModel<Multiple extends true ? string[] : string | null>({
  required: true,
})

/**
 * The choices, then the labels
 */
const items = computed<
  { value: string; label: string; badge?: Pick<Label, 'name' | 'color'> }[]
>(() => [
  ...(props.choices ?? []),
  ...props.labels.map((label) => ({
    value: label.id,
    label: label.name,
    badge: label,
  })),
])

/**
 * Returns true if the picker offers to create a label of this name
 */
function creatable(name: string) {
  const lower = name.toLocaleLowerCase()
  return (
    props.create !== undefined &&
    name !== '' &&
    name.length <= LABEL_NAME_MAX &&
    !props.labels.some((label) => label.name.toLocaleLowerCase() === lower)
  )
}
</script>

<template>
  <!-- the picker can't take our generic as its own, so we pass it the single-pick types. They are the same at runtime -->
  <ItemPicker
    :model-value="selected as string | null"
    @update:model-value="selected = $event as typeof selected"
    :multiple="multiple as false"
    :items="items"
    :title="title ?? $t('general.labels')"
    :creates="create !== undefined"
  >
    <template #default="{ picked }">
      <UButton
        color="neutral"
        variant="outline"
        block
        trailing-icon="material-symbols:keyboard-arrow-down-rounded"
        :ui="{ label: 'flex min-w-0 grow flex-wrap gap-2' }"
        :class="[
          'outline-primary/25 focus-visible:ring-primary',
          { 'text-dimmed': picked.length === 0 },
        ]"
      >
        <template v-if="picked.length">
          <template v-for="item of picked" :key="item.value">
            <LabelBadge v-if="item.badge" :label="item.badge" />
            <span v-else class="flex h-7 items-center">{{ item.label }}</span>
          </template>
        </template>
        <span v-else class="flex h-7 items-center">
          {{ placeholder }}
        </span>
      </UButton>
    </template>

    <template #item="{ item }">
      <LabelBadge v-if="item.badge" :label="item.badge" />
      <template v-else>{{ item.label }}</template>
    </template>

    <template #after="{ search, choose }">
      <UButton
        v-if="creatable(search)"
        color="neutral"
        variant="subtle"
        block
        icon="material-symbols:add-rounded"
        @click="choose(create!(search))"
      >
        {{ $t('components.labelPicker.create') }}
        <LabelBadge :label="{ name: search, color: nameColor(search) }" />
      </UButton>
      <p v-else-if="labels.length === 0" class="text-muted p-2 text-sm">
        {{ $t('general.noLabels') }}
      </p>
    </template>
  </ItemPicker>
</template>
