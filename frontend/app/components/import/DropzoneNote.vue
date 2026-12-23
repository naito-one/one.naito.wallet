<script setup lang="ts">
import { IMPORT_FORMATS, SPREADSHEET_APPS } from '~/lib/import/registry'
import { SPREADSHEET_FORMATS } from '~/lib/import/sheet'
import { STATEMENT_FORMATS } from '~/lib/import/statement'
import type { ImportFailure } from '~/lib/import/types'

const { failure } = defineProps<{
  /**
   * Why the chosen file could not be read. Null to list the supported formats instead
   */
  failure: ImportFailure | null
}>()

/**
 * Every format we offer, on one line
 */
const formats = computed(() =>
  [
    ...SPREADSHEET_FORMATS,
    ...STATEMENT_FORMATS,
    ...IMPORT_FORMATS.filter((format) => !format.unlisted).map(
      (format) => format.label,
    ),
    ...SPREADSHEET_APPS,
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
