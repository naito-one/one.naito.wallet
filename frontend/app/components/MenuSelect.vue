<script setup lang="ts" generic="Value extends string">
// a button opening a menu to pick one of its options. On a touch screen, the options open as a list in a modal, like a native select
import type { DropdownMenuItem } from '@nuxt/ui'

const props = defineProps<{
  items: { value: Value; label: string; description?: string }[]
  /**
   * Accessible name of the list in the modal. It isn't shown
   */
  title: string
}>()

const value = defineModel<Value>({ required: true })

const touch = useTouch()

const menuOpen = ref(false)
const listing = ref(false)

function openMenu(open: boolean) {
  if (open && touch.value) {
    listing.value = true
    return
  }
  menuOpen.value = open
}

const menuItems = computed<DropdownMenuItem[]>(() =>
  props.items.map((item) => ({
    label: item.label,
    description: item.description,
    type: 'checkbox',
    checked: item.value === value.value,
    onSelect() {
      value.value = item.value
    },
  })),
)
</script>

<template>
  <UDropdownMenu :items="menuItems" :open="menuOpen" @update:open="openMenu">
    <slot />
  </UDropdownMenu>

  <SelectModal
    v-if="touch"
    v-model="value"
    v-model:open="listing"
    :items="items"
    :title="title"
  />
</template>
