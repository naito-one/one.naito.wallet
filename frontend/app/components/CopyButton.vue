<script setup lang="ts">
const props = defineProps<{
  /**
   * Text put on the clipboard
   */
  value: string
}>()

const { t } = useI18n()
const { copy, copied } = useClipboard({ copiedDuring: 750, legacy: true })
</script>

<template>
  <IconButton
    :label="
      copied
        ? t('components.copyButton.copied')
        : t('components.copyButton.copy')
    "
    :icon="
      copied
        ? 'material-symbols:check-rounded'
        : 'material-symbols:content-copy-outline-rounded'
    "
    color="neutral"
    :ui="{ base: copied ? 'cursor-default!' : '' }"
    variant="subtle"
    size="sm"
    :disabled="copied"
    @click="copy(props.value)"
  />
</template>
