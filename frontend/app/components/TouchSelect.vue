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
</script>

<template>
  <USelect
    v-bind="attrs"
    :model-value="value"
    @update:model-value="value = $event as Value"
    :items="items"
    :open="menuOpen"
    @update:open="openMenu"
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
