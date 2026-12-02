<script setup lang="ts">
import { IMPORT_FORMATS, PLANNED_IMPORT_FORMATS } from '~/lib/import/registry'
import type { ImportFailure } from '~/lib/import/types'

const { failure, first = [] } = defineProps<{
  /**
   * Why the chosen file could not be read. Null to list the supported formats instead
   */
  failure: ImportFailure | null
  /**
   * Formats listed before the wallet formats
   */
  first?: string[]
}>()

const { t } = useI18n()

/**
 * Every format on one line, marking the apps we don't read yet
 */
const formats = computed(() =>
  [
    ...first,
    ...IMPORT_FORMATS.map((format) => format.label),
    ...PLANNED_IMPORT_FORMATS.map((format) =>
      t('components.importDropzoneNote.planned', { format }),
    ),
  ].join(', '),
)
</script>

<template>
  <p v-if="failure" class="text-error text-sm">
    {{ $t(`components.importDropzoneNote.failures.${failure}`) }}
    <NaitoOneLink v-if="failure === 'unsupported'" page="support">{{
      $t('components.importDropzoneNote.support')
    }}</NaitoOneLink>
  </p>
  <p v-else class="text-muted text-sm">
    {{ $t('components.importDropzoneNote.formats', { formats }) }}
  </p>
</template>
