<script setup lang="ts">
const color = defineModel<string>()
const text = ref(color.value)

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const HEX_FULL = /^#[0-9a-f]{6}$/i

// input -> state (only when valid)
watch(text, (value) => {
  // only set it on change if it's a full hex
  if (value && HEX_FULL.test(value)) {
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
    // use color if valid hex, even if not full hex, after leaving the field
    color.value = text.value
  } else {
    // restore color picker valid color if invalid after leaving the field
    text.value = color.value
  }
}
</script>

<template>
  <UPopover arrow :content="{ align: 'start' }">
    <UInput
      v-model="text"
      type="text"
      :ui="{ leading: 'pointer-events-none' }"
      @blur="restore"
    >
      <template #leading>
        <span class="size-4 rounded-full" :style="{ backgroundColor: color }" />
      </template>
    </UInput>

    <template #content>
      <UColorPicker v-model="color" class="p-2" />
    </template>
  </UPopover>
</template>
