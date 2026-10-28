<script setup lang="ts" generic="Multiple extends boolean = false">
// TODO: placeholder design for picking several categories
import * as schema from '~/db/schema'
import type { CategoryNode } from '~/lib/categories'
import { useBlackText } from '~/utils'

const props = defineProps<{
  categories: schema.Category[]
  disabled?: boolean
  /**
   * Whether several categories can be picked. The modal then stays open until the user is done
   */
  multiple?: Multiple
  /**
   * Label of the button while no category is picked
   */
  placeholder?: string
  /**
   * Label of a choice above the tree that picks no category. Without it, a picked category can only be swapped for another
   */
  noneLabel?: string
}>()

const selected = defineModel<Multiple extends true ? string[] : string | null>({
  required: true,
})

const { t } = useI18n()

// Vue can't tell a generic prop is a boolean, so a bare `multiple` attribute arrives as an empty string
const many = computed(
  () => props.multiple === true || (props.multiple as unknown) === '',
)

const open = ref(false)
useModalHistory(open)

const byId = computed(
  () => new Map(props.categories.map((category) => [category.id, category])),
)

const ids = computed<string[]>(() => {
  const value = selected.value as string[] | string | null
  if (Array.isArray(value)) {
    return value
  }
  return value ? [value] : []
})

const current = computed(() =>
  ids.value.length === 1 ? byId.value.get(ids.value[0]!) : undefined,
)

const label = computed(() => {
  if (ids.value.length > 1) {
    return t('components.categoryPicker.count', ids.value.length)
  }
  return (
    current.value?.name ??
    props.noneLabel ??
    props.placeholder ??
    t('components.categoryPicker.choose')
  )
})

const defaultColor = '#eee'

/**
 * Categories picked while the modal is open, with `multiple`
 */
const draft = ref<string[]>([])

const modalHistory = useNuxtApp().$modalHistory

// the modal has its own history entry. we commit once it is gone, so a caller writing the selection to the URL doesn't write it to that entry
watch(open, async (value) => {
  if (!many.value) {
    return
  }
  if (value) {
    draft.value = ids.value
    return
  }
  await modalHistory.idle()
  selected.value = draft.value as typeof selected.value
})

function choose(category: CategoryNode) {
  if (!many.value) {
    selected.value = category.id as typeof selected.value
    open.value = false
    return
  }
  draft.value = draft.value.includes(category.id)
    ? draft.value.filter((id) => id !== category.id)
    : [...draft.value, category.id]
}

function chooseNone() {
  selected.value = null as typeof selected.value
  open.value = false
}

function clear() {
  draft.value = []
}
</script>

<template>
  <UButton
    color="neutral"
    variant="subtle"
    block
    :disabled="disabled"
    :icon="current?.icon"
    @click="open = true"
    :ui="{
      base: useBlackText(current?.color ?? defaultColor)
        ? 'text-black'
        : 'text-white',
    }"
    :style="{ 'background-color': current?.color ?? defaultColor }"
  >
    {{ label }}
  </UButton>

  <UModal
    v-model:open="open"
    :title="placeholder ?? $t('components.categoryPicker.choose')"
  >
    <template #body>
      <UButton
        v-if="noneLabel && !many"
        color="neutral"
        variant="soft"
        block
        class="mb-2"
        @click="chooseNone"
      >
        {{ noneLabel }}
      </UButton>
      <CategoryTree
        selectable
        :categories="categories"
        :selected-ids="many ? new Set(draft) : undefined"
        @select="choose"
      />
    </template>
    <template v-if="many" #footer>
      <div class="flex w-full gap-2">
        <UButton
          color="neutral"
          variant="soft"
          block
          icon="material-symbols:close-rounded"
          :disabled="draft.length === 0"
          @click="clear"
        >
          {{ $t('components.categoryPicker.clear') }}
        </UButton>
        <UButton block @click="open = false">
          {{ $t('components.categoryPicker.done') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
