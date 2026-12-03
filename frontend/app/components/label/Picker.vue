<script setup lang="ts">
import { type Label } from '~/db/schema'
import { LABEL_NAME_MAX } from '~/lib/labels'
import { nameColor } from '~/utils'

const props = defineProps<{
  labels: Pick<Label, 'id' | 'name' | 'color'>[]
  placeholder?: string
  /**
   * Called with the typed name when the user creates a label. Without it, the picker can't create labels
   */
  onCreate?: (name: string) => void // a prop rather than an emit, so we can tell whether the parent listens
}>()

const selected = defineModel<string[]>({ required: true })

const byId = computed(
  () => new Map(props.labels.map((label) => [label.id, label])),
)

const picked = computed(() =>
  selected.value.flatMap((id) => byId.value.get(id) ?? []),
)

const search = ref('')

const newName = computed(() => search.value.trim())

// by default the create option only shows when no label matches the search, so "Car" couldn't be created while "Carsharing" exists
const createItem = computed(() => {
  const name = newName.value.toLocaleLowerCase()
  const offered =
    props.onCreate &&
    name.length <= LABEL_NAME_MAX &&
    !props.labels.some((label) => label.name.toLocaleLowerCase() === name)
  return offered ? 'always' : false
})

function create() {
  props.onCreate!(newName.value)
  search.value = ''
}
</script>

<template>
  <USelectMenu
    v-model="selected"
    v-model:search-term="search"
    :items="labels"
    value-key="id"
    label-key="name"
    multiple
    :create-item="createItem"
    :placeholder="placeholder"
    :ui="{ itemLabel: 'flex' }"
    @create="create"
  >
    <template #default="{ ui }">
      <div v-if="picked.length" class="flex min-w-0 grow flex-wrap gap-2">
        <LabelBadge v-for="label of picked" :key="label.id" :label="label" />
      </div>
      <span v-else :class="`${ui.placeholder()} flex h-7 items-center`">
        {{ placeholder ?? ' ' }}
      </span>
    </template>
    <template #item-label="{ item }">
      <LabelBadge :label="item" />
    </template>
    <template #create-item-label>
      <span class="flex items-center gap-2">
        {{ $t('components.labelPicker.create') }}
        <LabelBadge :label="{ name: newName, color: nameColor(newName) }" />
      </span>
    </template>
    <template #empty>{{ $t('general.noLabels') }}</template>
  </USelectMenu>
</template>
