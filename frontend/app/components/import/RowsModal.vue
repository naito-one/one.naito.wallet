<script lang="ts">
import type { PreparedMerge } from '~/lib/import/merge'
import type { Sheet } from '~/lib/import/sheet'

/**
 * A file the user chose to import: a spreadsheet, or a wallet export to merge
 */
export type ImportFile =
  | { kind: 'sheet'; sheets: Sheet[] }
  | { kind: 'merge'; prepared: PreparedMerge }
</script>

<script setup lang="ts">
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { reviewMerge, suggestMergeDecisions } from '~/lib/import/merge'
import {
  reviewSheet,
  sheetSources,
  suggestDecisions,
  writeImport,
  type Decisions,
  type ImportWallet,
  type Review,
  type PickedCategory,
  type Sources,
} from '~/lib/import/review'
import {
  analyseSheet,
  readRows,
  type ReadSettings,
  type SourceRow,
} from '~/lib/import/sheet'
import {
  findTemplate,
  rememberDecisions,
  rememberedDecisions,
  saveTemplate,
  sheetSignature,
  templateFits,
} from '~/lib/import/templates'
import { session } from '~/lib/session'
import { runAfterRedraw } from '~/utils'

const file = defineModel<ImportFile | null>({ required: true })

const { wallet } = defineProps<{ wallet: ImportWallet }>()

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()

const open = useTargetModal(file)
useModalHistory(open, () => !busy.value)

const { accounts } = useWalletAccounts(() => wallet.id)
const { categories } = useWalletCategories(() => wallet.id)
const { labels } = useWalletLabels(() => wallet.id)

type Step = 'columns' | 'mapping' | 'rows'

const step = ref<Step>('columns')
const busy = ref(false)

// spreadsheet only
const sheetName = ref('')
const settings = ref<ReadSettings>({
  header: -1,
  roles: [],
  dateOrder: 'dmy',
  decimal: '.',
  cleanText: true,
})
const autoCategorise = ref(true)
const template = shallowRef<schema.ImportTemplate | null>(null)
const updateTemplate = ref(true)
const templateName = ref('')
// shallow, because a file can hold thousands of rows
const sourceRows = shallowRef<SourceRow[]>([])

const sources = shallowRef<Sources>({
  accounts: [],
  categories: [],
  labels: [],
})
const decisions = shallowRef<Decisions>({
  accounts: new Map(),
  categories: new Map(),
  labels: new Map(),
})
const review = shallowRef<Review | null>(null)
// rows the user checked or unchecked, by key. going back to the mapping keeps them, since the keys stay the same
const toggled = shallowRef(new Map<number, boolean>())
const picked = shallowRef(new Map<number, PickedCategory>())

/**
 * Keys of the rows to import. A row the user didn't check or uncheck keeps what the review selects
 */
const checked = computed({
  get: () =>
    new Set(
      (review.value?.rows ?? [])
        .filter((row) => toggled.value.get(row.key) ?? row.checked)
        .map((row) => row.key),
    ),
  set: (keys) => {
    toggled.value = new Map(
      (review.value?.rows ?? [])
        .filter((row) => keys.has(row.key) !== row.checked)
        .map((row) => [row.key, keys.has(row.key)]),
    )
  },
})

/**
 * Forget which rows the user checked and which categories they picked
 */
function forgetRows() {
  toggled.value = new Map()
  picked.value = new Map()
}

const sheet = computed(() =>
  file.value?.kind === 'sheet'
    ? file.value.sheets.find((one) => one.name === sheetName.value)
    : undefined,
)

const sheetItems = computed(() =>
  file.value?.kind === 'sheet' ? file.value.sheets.map((one) => one.name) : [],
)

/**
 * Detect how to read `sheet`, and find the user's template for files like it if one fits
 */
async function detect(sheet: Sheet) {
  const layout = analyseSheet(sheet)
  const found = await findTemplate(db, sheetSignature(sheet, layout.header))
  return {
    layout,
    template: found && templateFits(sheet, found.mapping) ? found : null,
  }
}

/**
 * Read `name` with the user's template for files like it, or with what we detect
 */
async function useSheet(
  name: string,
  detected?: Awaited<ReturnType<typeof detect>>,
) {
  if (file.value?.kind !== 'sheet') {
    return
  }
  sheetName.value = name
  forgetRows()
  const chosen = sheet.value!
  const { layout, template: found } = detected ?? (await detect(chosen))
  settings.value = {
    header: layout.header,
    roles: layout.roles,
    dateOrder: layout.dateOrder ?? 'dmy',
    decimal: layout.decimal ?? '.',
    cleanText: true,
  }
  autoCategorise.value = true
  template.value = found
  templateName.value = found?.name ?? ''
  updateTemplate.value = true
  if (!template.value) {
    step.value = 'columns'
    return
  }
  const { mapping } = template.value
  settings.value = {
    header: mapping.header,
    roles: mapping.roles,
    dateOrder: mapping.dateOrder,
    decimal: mapping.decimal,
    cleanText: mapping.cleanText,
  }
  autoCategorise.value = mapping.autoCategorise
  sourceRows.value = readRows(chosen, settings.value)
  sources.value = sheetSources(sourceRows.value)
  const remembered = await rememberedDecisions(
    db,
    wallet.id,
    sources.value,
    mapping,
  )
  decisions.value = remembered.decisions
  // a template the wallet fully answers skips straight to the rows
  if (remembered.settled) {
    await toRows()
  } else {
    step.value = 'mapping'
  }
}

watch(
  file,
  async (chosen) => {
    review.value = null
    template.value = null
    forgetRows()
    if (!chosen) {
      return
    }
    busy.value = true
    try {
      if (chosen.kind === 'sheet') {
        const first = await firstSheet(chosen.sheets)
        await useSheet(first.name, first.detected)
      } else {
        sources.value = chosen.prepared.sources
        decisions.value = await suggestMergeDecisions(
          db,
          wallet.id,
          chosen.prepared,
        )
        step.value = 'mapping'
      }
    } catch (e) {
      failed(t('components.importRowsModal.failed'), e)
      file.value = null
    } finally {
      busy.value = false
    }
  },
  { immediate: true },
)

/**
 * Get the first sheet one of the user's templates reads. Without one, get the first sheet holding something, since workbooks often start with a cover sheet
 */
async function firstSheet(sheets: Sheet[]) {
  const filled = sheets.filter((one) => one.rows.length > 1)
  for (const one of filled) {
    const detected = await detect(one)
    if (detected.template) {
      return { name: one.name, detected }
    }
  }
  return { name: (filled[0] ?? sheets[0]!).name, detected: undefined }
}

const readable = computed(
  () =>
    settings.value.roles.includes('date') &&
    ['amount', 'credit', 'debit'].some((role) =>
      settings.value.roles.includes(role as ReadSettings['roles'][number]),
    ),
)

async function toMapping() {
  if (!sheet.value) {
    return
  }
  sourceRows.value = readRows(sheet.value, settings.value)
  sources.value = sheetSources(sourceRows.value)
  // other columns read other rows, so the keys change
  forgetRows()
  decisions.value = await suggestDecisions(
    db,
    wallet.id,
    sources.value,
    decisions.value,
  )
  step.value = 'mapping'
}

async function toRows() {
  const chosen = file.value
  if (!chosen) {
    return
  }
  const reviewed =
    chosen.kind === 'sheet'
      ? await reviewSheet(db, {
          wallet,
          rows: sourceRows.value,
          decisions: decisions.value,
          autoCategorise: autoCategorise.value,
          unnamedAccount: t('components.importRowsModal.unnamedAccount'),
        })
      : await reviewMerge(db, chosen.prepared, decisions.value)
  review.value = reviewed
  // a category the previous review created has another id in this one
  picked.value = new Map(
    [...picked.value].filter(
      ([, { categoryId }]) =>
        categoryId === null ||
        rowCategories.value.some((row) => row.id === categoryId),
    ),
  )
  step.value = 'rows'
}

/**
 * Run a step change, showing the next button as loading meanwhile
 */
async function advance(next: () => Promise<void>) {
  if (busy.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    await next()
  } catch (e) {
    failed(t('components.importRowsModal.failed'), e)
  } finally {
    busy.value = false
  }
}

function back() {
  step.value =
    step.value === 'rows'
      ? 'mapping'
      : file.value?.kind === 'sheet'
        ? 'columns'
        : 'mapping'
}

const rowAccounts = computed(() => {
  const byId = new Map(
    accounts.value.map((row) => [
      row.id,
      { name: row.name, currency: row.currency },
    ]),
  )
  for (const row of review.value?.created.accounts.values() ?? []) {
    byId.set(row.id!, { name: row.name, currency: row.currency })
  }
  return byId
})

// a category the import creates is offered too. It has every field the picker reads
const rowCategories = computed(() => [
  ...categories.value,
  ...([
    ...(review.value?.created.categories.values() ?? []),
  ] as schema.Category[]),
])

const toImport = computed(() =>
  (review.value?.rows ?? [])
    .filter((row) => checked.value.has(row.key))
    .map((row) =>
      picked.value.has(row.key)
        ? { ...row, categoryId: picked.value.get(row.key)!.categoryId }
        : row,
    ),
)

const uncategorised = computed(
  () => toImport.value.filter((row) => !row.categoryId).length,
)

/**
 * Remember how this file was read, so the next file like it imports in one step
 */
async function remember() {
  const chosen = sheet.value
  const ownerId = session.value?.userId
  if (!chosen || !ownerId) {
    return
  }
  const mapping = await rememberDecisions(
    db,
    wallet.id,
    {
      sheet: chosen.name,
      ...settings.value,
      autoCategorise: autoCategorise.value,
      accounts: {},
      categories: {},
      labels: {},
    },
    decisions.value,
  )
  await saveTemplate(db, {
    ownerId,
    id: updateTemplate.value ? template.value?.id : undefined,
    name: templateName.value.trim() || null,
    signature: sheetSignature(chosen, settings.value.header),
    mapping,
  })
}

async function onImport() {
  const reviewed = review.value
  if (!reviewed || uncategorised.value > 0) {
    return
  }
  await advance(async () => {
    const rows = toImport.value
    await writeImport(db, reviewed, rows)
    // the rows are in, so a template we can't save doesn't fail the import
    try {
      await remember()
    } catch (e) {
      failed(t('components.importRowsModal.templateFailed'), e)
    }
    toast.add({
      title: t('components.importRowsModal.imported', rows.length),
      color: 'success',
    })
    file.value = null
  })
}
</script>

<template>
  <UModal
    v-model:open="open"
    fullscreen
    :dismissible="!busy"
    :title="$t(`components.importRowsModal.steps.${step}`)"
    :ui="{ body: 'flex flex-col' }"
  >
    <template #body>
      <div class="mx-auto flex w-full max-w-4xl grow flex-col gap-4">
        <template v-if="step === 'columns' && sheet">
          <UAlert
            v-if="template"
            color="info"
            variant="subtle"
            :description="$t('components.importRowsModal.templateUsed')"
          />
          <UFormField
            v-if="sheetItems.length > 1"
            :label="$t('components.importRowsModal.sheet')"
          >
            <USelect
              :model-value="sheetName"
              :items="sheetItems"
              class="w-full sm:w-64"
              @update:model-value="advance(() => useSheet($event))"
            />
          </UFormField>
          <ImportColumns v-model="settings" :sheet="sheet" />
          <USwitch
            v-model="autoCategorise"
            :label="$t('components.importRowsModal.autoCategorise')"
            :description="
              $t('components.importRowsModal.autoCategoriseDescription')
            "
          />
        </template>

        <ImportMapping
          v-else-if="step === 'mapping'"
          v-model="decisions"
          :sources="sources"
          :accounts="accounts"
          :categories="categories"
          :labels="labels"
          :merge="file?.kind === 'merge'"
        />

        <ImportRows
          v-else-if="step === 'rows' && review"
          v-model:checked="checked"
          v-model:picked="picked"
          :rows="review.rows"
          :accounts="rowAccounts"
          :categories="rowCategories"
        />

        <div
          v-if="step === 'rows' && file?.kind === 'sheet' && session"
          class="flex flex-wrap items-end gap-4"
        >
          <UFormField
            :label="$t('components.importRowsModal.templateName')"
            :description="
              $t('components.importRowsModal.templateNameDescription')
            "
            class="w-full sm:w-64"
          >
            <UInput v-model="templateName" class="w-full" />
          </UFormField>
          <USwitch
            v-if="template"
            v-model="updateTemplate"
            :label="$t('components.importRowsModal.updateTemplate')"
          />
        </div>

        <p v-if="step === 'columns' && !readable" class="text-error text-sm">
          {{ $t('components.importRowsModal.needsColumns') }}
        </p>
        <p
          v-if="step === 'rows' && uncategorised > 0"
          class="text-error text-sm"
        >
          {{ $t('components.importRowsModal.uncategorised', uncategorised) }}
        </p>

        <div class="mt-auto flex gap-2">
          <UButton
            v-if="
              step !== 'columns' &&
              !(step === 'mapping' && file?.kind === 'merge')
            "
            color="neutral"
            variant="soft"
            block
            :disabled="busy"
            @click="back()"
          >
            {{ $t('components.importRowsModal.back') }}
          </UButton>
          <UButton
            v-else
            color="neutral"
            variant="soft"
            block
            :disabled="busy"
            @click="file = null"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton
            v-if="step === 'columns'"
            block
            :loading="busy"
            :disabled="!readable"
            @click="advance(toMapping)"
          >
            {{ $t('components.importRowsModal.next') }}
          </UButton>
          <UButton
            v-else-if="step === 'mapping'"
            block
            :loading="busy"
            @click="advance(toRows)"
          >
            {{ $t('components.importRowsModal.next') }}
          </UButton>
          <UButton
            v-else
            block
            icon="material-symbols:upload-rounded"
            :loading="busy"
            :disabled="toImport.length === 0 || uncategorised > 0"
            @click="onImport()"
          >
            {{ $t('components.importRowsModal.import', toImport.length) }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
