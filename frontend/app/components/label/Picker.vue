<script setup lang="ts">
import { type Label } from '~/db/schema'

const props = defineProps<{
  labels: Label[]
  placeholder?: string
}>()

const selected = defineModel<string[]>({ required: true })

const byId = computed(
  () => new Map(props.labels.map((label) => [label.id, label])),
)

const picked = computed(() =>
  selected.value.flatMap((id) => byId.value.get(id) ?? []),
)
</script>

<template>
  <USelectMenu
    v-model="selected"
    :items="labels"
    value-key="id"
    label-key="name"
    multiple
    :placeholder="placeholder"
    :ui="{ itemLabel: 'flex' }"
  >
    <template #default="{ ui }">
      <div v-if="picked.length" class="flex min-w-0 grow flex-wrap gap-2">
        <LabelBadge
          class="w-auto"
          v-for="label of picked"
          :key="label.id"
          :label="label"
        />
      </div>
      <span v-else :class="`${ui.placeholder()} flex h-7 items-center`">
        {{ placeholder ?? ' ' }}
      </span>
    </template>
    <template #item-label="{ item }">
      <LabelBadge :label="item" />
    </template>
    <template #empty>{{ $t('general.noLabels') }}</template>
  </USelectMenu>
</template>
