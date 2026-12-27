<script setup lang="ts">
import * as schema from '~/db/schema'
import type { Categoriser, PayeeNamer } from '~/lib/import/categorise'
import {
  categoryExample,
  payeeExample,
  payeeNameExample,
} from '~/lib/import/examples'
import type { ReadSettings, Sheet } from '~/lib/import/sheet'

const { sheet, categorise, named, missingId, categories } = defineProps<{
  sheet: Sheet
  /**
   * Picks the category of a row as the import would
   */
  categorise: Categoriser
  /**
   * Gives a payee its name in the wallet as the import would
   */
  named: PayeeNamer
  missingId: string
  categories: schema.Category[]
  /**
   * True while the review runs again after a switch changed
   */
  busy: boolean
}>()

const settings = defineModel<ReadSettings>('settings', { required: true })
const autoCategorise = defineModel<boolean>('autoCategorise', {
  required: true,
})

const walletPayees = defineModel<boolean>('walletPayees', { required: true })

const payeeSample = computed(() => payeeExample(sheet, settings.value))

const nameSample = computed(() =>
  payeeNameExample(sheet, settings.value, named),
)

const categoriesById = computed(
  () => new Map(categories.map((category) => [category.id, category])),
)

const categorySample = computed(() => {
  const found = categoryExample(sheet, settings.value, categorise, missingId)
  const shown = found && categoriesById.value.get(found.categoryId)
  return shown ? { row: found.row, category: shown } : null
})

const missing = computed(() => categoriesById.value.get(missingId))

// shown on the example, as the import would write the row
const shownCategory = computed(() =>
  autoCategorise.value ? categorySample.value?.category : missing.value,
)
</script>

<template>
  <div v-if="payeeSample" class="flex flex-col gap-2">
    <USwitch
      :model-value="settings.cleanText"
      :label="$t('components.importColumns.cleanText')"
      :loading="busy"
      :disabled="busy"
      @update:model-value="settings = { ...settings, cleanText: $event }"
    />
    <dl
      class="bg-elevated grid grid-cols-[auto_1fr] gap-x-3 rounded-md p-3 text-sm"
    >
      <dt class="text-muted">{{ $t('general.payee') }}</dt>
      <dd class="truncate font-medium">
        {{
          (settings.cleanText ? payeeSample.on : payeeSample.off).payee ?? '—'
        }}
      </dd>
      <dt class="text-muted">{{ $t('general.description') }}</dt>
      <dd class="line-clamp-2 break-all">
        {{
          (settings.cleanText ? payeeSample.on : payeeSample.off).description ??
          '—'
        }}
      </dd>
    </dl>
  </div>
  <div v-if="nameSample" class="flex flex-col gap-2">
    <USwitch
      v-model="walletPayees"
      :label="$t('components.importRowsModal.walletPayees')"
      :loading="busy"
      :disabled="busy"
    />
    <dl
      class="bg-elevated grid grid-cols-[auto_1fr] gap-x-3 rounded-md p-3 text-sm"
    >
      <dt class="text-muted">{{ $t('general.payee') }}</dt>
      <dd class="truncate font-medium">
        {{ (walletPayees ? nameSample.on : nameSample.off) ?? '—' }}
      </dd>
    </dl>
  </div>
  <div v-if="categorySample" class="flex flex-col gap-2">
    <USwitch
      v-model="autoCategorise"
      :label="$t('components.importRowsModal.autoCategorise')"
      :loading="busy"
      :disabled="busy"
    />
    <div class="bg-elevated flex items-center gap-3 rounded-md p-3">
      <CategoryIcon
        v-if="shownCategory"
        :icon="shownCategory.icon"
        :color="shownCategory.color"
        class="size-8"
      />
      <div class="flex w-0 grow flex-col">
        <span class="truncate font-medium">
          {{ shownCategory?.name }}
        </span>
        <span class="text-muted truncate text-sm">
          {{ categorySample.row.text }}
        </span>
      </div>
    </div>
  </div>
</template>
