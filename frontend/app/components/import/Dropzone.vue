<script setup lang="ts">
const file = defineModel<File | null>({ required: true })

const {
  reading,
  loading = false,
  disabled = false,
} = defineProps<{
  /**
   * File types the browser offers to choose, in the format of the input's `accept` attribute
   */
  accept: string
  /**
   * Whether the chosen file is being read
   */
  reading: boolean
  /**
   * Whether we wait for something else to load before taking a file
   */
  loading?: boolean
  disabled?: boolean
}>()

const busy = computed(() => reading || loading)
const inactive = computed(() => busy.value || disabled)
</script>

<template>
  <!-- the preview would show the chosen file as a broken image until we take it -->
  <UFileUpload
    v-model="file"
    class="w-full select-none"
    :accept="accept"
    :preview="false"
    :disabled="inactive"
    :icon="busy ? 'material-symbols:progress-activity' : undefined"
    :label="
      reading
        ? $t('components.importDropzone.reading')
        : $t('components.importDropzone.label')
    "
    :ui="{
      // Nuxt UI drops its hover style when disabled, but still marks the dropzone as dragging
      // the area variant draws its icon inside a round avatar, so we spin the whole avatar
      avatar: busy ? 'animate-spin' : undefined,
      base: inactive
        ? 'bg-elevated data-[dragging=true]:bg-elevated'
        : 'hover:bg-elevated data-[dragging=true]:bg-primary/25',
    }"
  />
</template>
