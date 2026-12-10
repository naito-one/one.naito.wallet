<script setup lang="ts">
import { useVirtualizer } from '@tanstack/vue-virtual'
import { categoryIconNames } from '~/lib/categoryIcons'

const icon = defineModel<string>({ required: true })

const open = ref(false)
const search = ref('')
// the grid follows once the typing stops, because each search filters thousands of names
const settled = refDebounced(search, 300)
const names = ref<string[]>([])

watch(open, async () => {
  if (open.value && names.value.length === 0) {
    names.value = await categoryIconNames()
  }
})

/**
 * Name shown to the user, such as `home outline rounded` for `material-symbols:home-outline-rounded`
 */
function label(name: string) {
  return name.slice(name.indexOf(':') + 1).replaceAll('-', ' ')
}

const matches = computed(() => {
  const query = settled.value.trim().toLowerCase().replace(/\s+/g, ' ')
  return query
    ? names.value.filter((name) => label(name).includes(query))
    : names.value
})

const COLUMNS = 6

const scroller = useTemplateRef('scroller')
// the grid fills the modal on a small screen, so the cells grow with it
const { width } = useElementSize(scroller)
const cell = computed(() => (width.value || 320) / COLUMNS)

const virtualizer = useVirtualizer(
  computed(() => {
    // the grid only mounts once the popover opens. Reading the element here recomputes the options then, which tells the virtualizer
    const element = scroller.value
    return {
      count: Math.ceil(matches.value.length / COLUMNS),
      getScrollElement: () => element,
      estimateSize: () => cell.value,
      overscan: 4,
    }
  }),
)

watch(matches, () => virtualizer.value.scrollToOffset(0))
watch(cell, () => virtualizer.value.measure())

function choose(name: string) {
  icon.value = name
  open.value = false
}
</script>

<template>
  <PopoverModal
    v-model:open="open"
    :title="$t('components.categoryIconPicker.choose')"
  >
    <UButton
      color="neutral"
      variant="outline"
      :icon="icon"
      :label="$t('components.categoryIconPicker.choose')"
    />

    <template #body="{ wide }">
      <UInput
        v-model="search"
        icon="i-material-symbols-search-rounded"
        :placeholder="$t('components.categoryIconPicker.search')"
        :loading="names.length === 0"
        class="w-full"
      />
      <div
        ref="scroller"
        class="h-80 overflow-y-auto"
        :class="wide ? 'w-80' : 'w-full'"
        :style="{ '--cell': `${cell}px` }"
      >
        <div
          class="relative w-full"
          :style="{ height: `${virtualizer.getTotalSize()}px` }"
        >
          <div
            v-for="row in virtualizer.getVirtualItems()"
            :key="row.index"
            class="absolute flex w-full"
            :style="{ height: `${cell}px`, top: `${row.start}px` }"
          >
            <IconButton
              v-for="name in matches.slice(
                row.index * COLUMNS,
                (row.index + 1) * COLUMNS,
              )"
              :key="name"
              :label="label(name)"
              :icon="name"
              :color="name === icon ? 'primary' : 'neutral'"
              :variant="name === icon ? 'soft' : 'ghost'"
              class="size-(--cell) justify-center p-0"
              :ui="{ leadingIcon: 'size-[calc(var(--cell)*0.5)]!' }"
              @click="choose(name)"
            />
          </div>
        </div>
        <p v-if="settled.trim()" class="text-muted p-2 text-center text-sm">
          {{ $t('components.categoryIconPicker.broader') }}
        </p>
      </div>
    </template>
  </PopoverModal>
</template>
