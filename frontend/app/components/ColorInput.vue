<script setup lang="ts">
import Color from 'colorjs.io'

const props = defineProps<{
  /**
   * Colour shown while the field is empty. With it, emptying the field empties the model. Without it, emptying the field restores the previous colour
   */
  fallback?: string
}>()

const color = defineModel<string>()
const text = ref(color.value)

const shown = computed({
  get: () => color.value || props.fallback,
  set: (value) => {
    // the picker sends back every colour it is given, rounded. That echo must not replace an empty model with the fallback
    if (!value || !shown.value || Color.deltaE2000(value, shown.value) >= 1) {
      color.value = value
    }
  },
})

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const HEX_FULL = /^#[0-9a-f]{6}$/i

// input -> picker, only when valid
watch(text, (value) => {
  if ((value && HEX_FULL.test(value)) || (!value && props.fallback)) {
    color.value = value
  }
})

// picker -> input
watch(color, (value) => {
  if (value !== text.value) text.value = value
})

function restore() {
  const validHex = HEX.test(text.value ?? '')
  if (validHex) {
    // on blur, accept a valid short hex
    color.value = text.value
  } else {
    // on blur, restore the picker's color if the text is invalid
    text.value = color.value
  }
}
</script>

<template>
  <UPopover arrow :content="{ align: 'start' }" :ui="{ content: 'touch-none' }">
    <UInput
      v-model="text"
      type="text"
      :placeholder="fallback"
      :ui="{ leading: 'pointer-events-none' }"
      @blur="restore"
    >
      <template #leading>
        <span class="size-4 rounded-full" :style="{ backgroundColor: shown }" />
      </template>
    </UInput>

    <template #content>
      <UColorPicker v-model="shown" class="p-2" />
    </template>
  </UPopover>
</template>
