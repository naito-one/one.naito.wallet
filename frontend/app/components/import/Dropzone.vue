<script setup lang="ts">
const file = defineModel<File | null>({ required: true })

const { reading, disabled = false } = defineProps<{
  /**
   * File types the browser offers to choose, in the format of the input's `accept` attribute
   */
  accept: string
  /**
   * Whether the chosen file is being read
   */
  reading: boolean
  disabled?: boolean
}>()

const inactive = computed(() => reading || disabled)
</script>

<template>
  <!-- the preview would show the chosen file as a broken image until we take it -->
  <UFileUpload
    v-model="file"
    class="w-full select-none"
    :accept="accept"
    :preview="false"
    :disabled="inactive"
    :label="
      reading
        ? $t('components.importDropzone.reading')
        : $t('components.importDropzone.label')
    "
    :ui="{
      // Nuxt UI drops its hover style when disabled, but still marks the dropzone as dragging
      base: inactive
        ? 'bg-elevated data-[dragging=true]:bg-elevated'
        : 'hover:bg-elevated data-[dragging=true]:bg-primary/25',
    }"
  />
</template>
