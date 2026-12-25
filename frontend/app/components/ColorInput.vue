<script setup lang="ts">
import Color from 'colorjs.io'

const props = defineProps<{
  /**
   * Colour used while the field is empty, such as one made from the name
   */
  fallback: string
}>()

const color = defineModel<string>({ required: true })
const text = ref(color.value)

const shown = computed({
  get: () => color.value || props.fallback,
  set: (value) => {
    // the picker sends back every colour it is given, rounded. That echo must not replace an empty model with the fallback
    if (!value || Color.deltaE2000(value, shown.value) >= 1) {
      color.value = value ?? ''
    }
  },
})

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const HEX_FULL = /^#[0-9a-f]{6}$/i

// input -> picker, only when valid
watch(text, (value) => {
  if (!value || HEX_FULL.test(value)) {
    color.value = value
  }
})

// picker -> input
watch(color, (value) => {
  if (value !== text.value) text.value = value
})

function restore() {
  if (HEX.test(text.value)) {
    // on blur, accept a valid short hex
    color.value = text.value
  } else {
    // on blur, restore the picker's color if the text is invalid
    text.value = color.value
  }
}
</script>

<template>
  <!-- the swatch only opens the picker, so setting the colour never opens the keyboard -->
  <div class="flex">
    <PopoverModal :title="$t('general.color')" compact>
      <button
        type="button"
        class="ring-accented focus-visible:outline-primary w-1/2 shrink-0 cursor-pointer rounded-s-md ring ring-inset focus-visible:outline-2"
        :style="{ backgroundColor: shown }"
        :aria-label="$t('components.colorInput.choose')"
      />
      <template #body="{ wide }">
        <!-- the popover opens below the field, which already shows the colour -->
        <div
          v-if="!wide"
          class="ring-accented h-10 rounded-md ring ring-inset"
          :style="{ backgroundColor: shown }"
        />
        <UColorPicker
          v-model="shown"
          :size="wide ? 'md' : 'xl'"
          class="touch-none self-center"
        />
      </template>
    </PopoverModal>
    <UInput
      v-model="text"
      type="text"
      :placeholder="fallback"
      :aria-label="$t('general.color')"
      class="w-1/2"
      :ui="{ base: 'rounded-s-none' }"
      @blur="restore"
    >
      <template v-if="text" #trailing>
        <IconButton
          :label="$t('components.colorInput.clear')"
          icon="material-symbols:close-rounded"
          color="neutral"
          variant="ghost"
          size="sm"
          class="p-0"
          @click="color = ''"
        />
      </template>
    </UInput>
  </div>
</template>
