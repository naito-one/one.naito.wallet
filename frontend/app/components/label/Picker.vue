<script setup lang="ts">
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
}>()

const selected = defineModel<string[]>({ required: true })

const items = computed(() =>
  props.labels.map((label) => ({
    ...label,
    value: label.id,
    label: label.name,
  })),
)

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
  <ItemPicker
    v-model="selected"
    multiple
    :items="items"
    :title="$t('general.labels')"
  >
    <template #default="{ picked }">
      <UButton
        color="neutral"
        variant="outline"
        block
        trailing-icon="material-symbols:keyboard-arrow-down-rounded"
        :ui="{ label: 'flex min-w-0 grow flex-wrap gap-2' }"
        class="outline-primary/25 focus-visible:ring-primary"
      >
        <template v-if="picked.length">
          <LabelBadge v-for="label of picked" :key="label.id" :label="label" />
        </template>
        <span v-else class="text-dimmed flex h-7 items-center">
          {{ placeholder }}
        </span>
      </UButton>
    </template>

    <template #item="{ item }">
      <LabelBadge :label="item" />
    </template>

    <template #after="{ search, choose }">
      <UButton
        v-if="creatable(search)"
        color="neutral"
        variant="soft"
        block
        icon="material-symbols:add-rounded"
        @click="choose(create!(search))"
      >
        {{ $t('components.labelPicker.create') }}
        <LabelBadge :label="{ name: search, color: nameColor(search) }" />
      </UButton>
      <p v-else-if="items.length === 0" class="text-muted p-2 text-sm">
        {{ $t('general.noLabels') }}
      </p>
    </template>
  </ItemPicker>
</template>
