<script lang="ts">
import { ref } from 'vue'

// the select whose menu is open, across every select of the page
const openMenu = ref<symbol | null>(null)
</script>

<script
  setup
  lang="ts"
  generic="Value extends string | number | null | undefined"
>
// a `USelect` that suits a touch screen. There, its options open as a list in a modal, like a native select
import type { SelectItem } from '@nuxt/ui'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  items: SelectItem[]
}>()

const value = defineModel<Value>({ required: true })

const attrs = useAttrs()

// a long value or option wraps instead of being cut off. A caller's own classes come after these, so they win
const ui = computed(() => {
  const own = (attrs.ui ?? {}) as Record<string, string>
  return {
    ...own,
    value: `min-w-0 grow text-start wrap-break-word whitespace-normal ${own.value ?? ''}`,
    itemLabel: `wrap-break-word whitespace-normal ${own.itemLabel ?? ''}`,
  }
})

const touch = useTouch()

const id = Symbol()
const menuOpen = computed(() => openMenu.value === id)
const listing = ref(false)

// a select removed with its menu open would keep the next click from opening another
onUnmounted(() => {
  if (menuOpen.value) openMenu.value = null
})

// a click on another select while a menu is open only closes that menu, like a click on empty space. Reka would open both, because the filter bar lets clicks through to its controls
function changeOpen(open: boolean) {
  if (!open) {
    if (menuOpen.value) openMenu.value = null
    return
  }
  if (openMenu.value !== null) {
    openMenu.value = null
    return
  }
  if (touch.value) {
    listing.value = true
    return
  }
  openMenu.value = id
}

// Reka opens a select when a finger lifts from it, even at the end of a scroll. iOS still sends that lift after a scroll
// so a touch opens the list on click instead. Only a tap sends a click
function onPointerUp(event: PointerEvent) {
  if (event.pointerType === 'touch') event.preventDefault()
}

function onClick() {
  if (touch.value) listing.value = true
}
</script>

<template>
  <USelect
    v-bind="attrs"
    :ui="ui"
    :model-value="value"
    @update:model-value="value = $event as Value"
    :items="items"
    :open="menuOpen"
    @update:open="changeOpen"
    @pointerup.capture="onPointerUp"
    @click="onClick"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </USelect>

  <SelectModal
    v-if="touch"
    v-model="value"
    v-model:open="listing"
    :items="items"
    :title="String(attrs['aria-label'] ?? '')"
  />
</template>
