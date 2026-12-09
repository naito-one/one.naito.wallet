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
import { defaultCategoryId } from '~/lib/categories'
import { MISSING_PATH } from '~/lib/import/categorise'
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
import { runAfterRedraw, solidToast } from '~/utils'

const file = defineModel<ImportFile | null>({ required: true })

const { wallet } = defineProps<{ wallet: ImportWallet }>()

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()

// true while we ask the user to confirm discarding the import
const discarding = ref(false)
const open = computed({
  get: () => file.value !== null,
  set: (value: boolean) => {
    // every way of closing the modal asks first, so a misclick doesn't lose the user's mapping
    if (!value) {
      discarding.value = true
    }
  },
})
// false while we prepare a new file, so the modal shows a loader instead of a step that isn't filled yet
const ready = ref(false)
useModalHistory(open, () => !busy.value)
useModalHistory(discarding)

function discard() {
  discarding.value = false
  file.value = null
}

const { accounts } = useWalletAccounts(() => wallet.id)
const { categories } = useWalletCategories(() => wallet.id)
const { labels } = useWalletLabels(() => wallet.id)

type Step = 'columns' | 'mapping' | 'rows'

const step = ref<Step>('columns')
// a wallet export has no columns to read
const steps = computed<Step[]>(() =>
  file.value?.kind === 'sheet'
    ? ['columns', 'mapping', 'rows']
    : ['mapping', 'rows'],
)
const stepIndex = computed(() => steps.value.indexOf(step.value))
// lowest step the user has seen of this file. A template can skip the steps before it
const reached = ref(0)
watch(stepIndex, (index) => {
  reached.value = Math.min(reached.value, index)
})
const busy = ref(false)

// spreadsheet only
const sheetName = ref('')
// true for Money Manager's spreadsheet. Its backup file holds more
const moneyManager = ref(false)
const settings = ref<ReadSettings>({
  header: -1,
  roles: [],
  dateOrder: 'dmy',
  decimal: '.',
  cleanText: true,
})
const autoCategorise = ref(true)
const template = shallowRef<schema.ImportTemplate | null>(null)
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
  moneyManager.value = layout.moneyManager
  settings.value = {
    header: layout.header,
    roles: layout.roles,
    dateOrder: layout.dateOrder ?? 'dmy',
    decimal: layout.decimal ?? '.',
    // a file with a payee column has its payee already
    cleanText: !layout.roles.includes('payee'),
  }
  autoCategorise.value = true
  template.value = found
  templateName.value = found?.name ?? ''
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
    ready.value = false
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
      reached.value = stepIndex.value
      ready.value = true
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
 * Get the first sheet one of the user's templates reads. Without one, get the first sheet with dates and amounts, since workbooks often start with a cover sheet or a budget
 */
async function firstSheet(sheets: Sheet[]) {
  const filled = sheets.filter((one) => one.rows.length > 1)
  const detections = []
  for (const one of filled) {
    const detected = await detect(one)
    if (detected.template) {
      return { name: one.name, detected }
    }
    detections.push({ name: one.name, detected })
  }
  return (
    detections.find(({ detected }) => readable(detected.layout.roles)) ??
    detections[0] ?? { name: sheets[0]!.name, detected: undefined }
  )
}

/**
 * Returns true if `roles` read a date and an amount, which every record needs
 */
function readable(roles: ReadSettings['roles']) {
  return (
    roles.includes('date') &&
    roles.some((role) => ['amount', 'credit', 'debit'].includes(role))
  )
}

const readsRecords = computed(() => readable(settings.value.roles))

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
  step.value = steps.value[stepIndex.value - 1]!
}

const rowAccounts = computed(() => {
  const byId = new Map(
    accounts.value.map((row) => [
      row.id,
      { name: row.name, currency: row.currency, decimals: row.decimals },
    ]),
  )
  for (const row of review.value?.created.accounts.values() ?? []) {
    byId.set(row.id!, {
      name: row.name,
      currency: row.currency,
      decimals: row.decimals!,
    })
  }
  return byId
})

/**
 * Currencies of the accounts the import creates that the wallet has no rate for yet. Those accounts start at one unit of the main currency
 */
const unratedCurrencies = computed(() => {
  const rated = new Set([
    wallet.currency,
    ...accounts.value.map((row) => row.currency),
  ])
  return [
    ...new Set(
      [...(review.value?.created.accounts.values() ?? [])]
        .map((row) => row.currency)
        .filter((currency) => !rated.has(currency)),
    ),
  ].sort()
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

const blocker = computed(() => {
  if (step.value === 'columns' && !readsRecords.value) {
    return t('components.importRowsModal.needsColumns')
  }
  if (step.value === 'rows' && uncategorised.value > 0) {
    return t('components.importRowsModal.uncategorised', uncategorised.value)
  }
  return undefined
})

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
    id: template.value?.id,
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
      icon: 'material-symbols:check-circle-outline-rounded',
      ui: solidToast,
    })
    file.value = null
  })
}

// the modal body, which is the column's parent, scrolls every step
const column = useTemplateRef<HTMLElement>('column')

// each step starts at its top, rather than where the user scrolled the step before
watch(step, () => column.value?.parentElement?.scrollTo({ top: 0 }))

const lg = useBreakpoint('lg')
</script>

<template>
  <UModal
    v-model:open="open"
    :fullscreen="!lg"
    :dismissible="!busy"
    :title="
      ready
        ? `${$t('components.importRowsModal.title')}: ${$t('components.importRowsModal.stepNumber', { step: $t(`components.importRowsModal.steps.${step}`), current: stepIndex + 1, total: steps.length })}`
        : $t('components.importRowsModal.title')
    "
    :ui="{
      body: 'flex flex-col',
      content: 'lg:max-w-4xl lg:h-[calc(100dvh-4rem)]',
    }"
  >
    <template #body>
      <div
        v-if="!ready"
        class="animate-delayed-fade-in flex grow flex-col items-center justify-center gap-3"
      >
        <UIcon
          name="material-symbols:progress-activity"
          class="text-primary size-10 animate-spin"
        />
        <p class="text-muted">
          {{ $t('components.importRowsModal.preparing') }}
        </p>
      </div>
      <div v-else ref="column" class="mx-auto flex w-full grow flex-col gap-4">
        <template v-if="step === 'columns' && sheet">
          <UAlert
            color="success"
            variant="soft"
            icon="material-symbols:check-circle-outline-rounded"
            :description="$t('components.importColumns.description')"
          />

          <h3 class="text-highlighted font-medium">
            {{ $t('components.importRowsModal.mappingTitle') }}
          </h3>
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

          <UAlert
            v-if="moneyManager"
            color="neutral"
            variant="soft"
            icon="material-symbols:info-outline-rounded"
            :description="$t('components.importRowsModal.moneyManagerBackup')"
          />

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

        <template v-else-if="step === 'rows' && review">
          <UAlert
            color="success"
            variant="soft"
            icon="material-symbols:check-circle-outline-rounded"
            :description="$t('components.importRowsModal.rowsDescription')"
          />

          <UAlert
            v-if="unratedCurrencies.length > 0"
            color="warning"
            variant="soft"
            icon="material-symbols:warning-outline-rounded"
            :description="
              $t('general.checkRates', {
                currencies: unratedCurrencies.join(', '),
              })
            "
          />

          <UFormField
            v-if="file?.kind === 'sheet' && session"
            :label="$t('components.importRowsModal.templateName')"
            :description="
              $t('components.importRowsModal.templateNameDescription')
            "
            :ui="{
              root: 'sm:flex sm:items-center sm:gap-4',
              container: 'grow sm:mt-0',
            }"
          >
            <UInput v-model="templateName" class="w-full" />
          </UFormField>

          <ImportRows
            v-model:checked="checked"
            v-model:picked="picked"
            :rows="review.rows"
            :accounts="rowAccounts"
            :categories="rowCategories"
            :missing-id="defaultCategoryId(wallet.idKey, MISSING_PATH)"
            :scroller="column?.parentElement ?? null"
          />
        </template>

        <div
          class="pointer-events-none sticky bottom-0 mt-auto flex flex-col gap-4 *:pointer-events-auto"
        >
          <UAlert
            v-if="step === 'columns' && template"
            color="success"
            variant="soft"
            icon="material-symbols:check-circle-outline-rounded"
            :description="$t('components.importRowsModal.templateUsed')"
          />
          <UAlert
            v-else-if="template && stepIndex > 0 && stepIndex === reached"
            color="success"
            variant="soft"
            icon="material-symbols:check-circle-outline-rounded"
            :description="$t(`components.importRowsModal.skipped.${step}`)"
          />
          <UAlert
            v-if="blocker"
            color="error"
            variant="soft"
            icon="material-symbols:error-outline-rounded"
            :description="blocker"
          />

          <div class="flex gap-2">
            <UButton
              v-if="stepIndex > 0"
              color="neutral"
              variant="subtle"
              block
              :disabled="busy"
              @click="back()"
            >
              {{ $t('components.importRowsModal.back') }}
            </UButton>
            <UButton
              v-else
              color="neutral"
              variant="subtle"
              block
              :disabled="busy"
              @click="open = false"
            >
              {{ $t('general.cancel') }}
            </UButton>
            <UButton
              v-if="step === 'columns'"
              block
              :loading="busy"
              :disabled="!readsRecords"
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
      </div>
    </template>
  </UModal>
  <UModal
    v-model:open="discarding"
    :title="$t('components.importRowsModal.discardTitle')"
  >
    <template #body>
      <p>{{ $t('components.importRowsModal.discardDescription') }}</p>
      <div class="mt-6 flex gap-2">
        <UButton
          color="neutral"
          variant="soft"
          block
          @click="discarding = false"
        >
          {{ $t('components.importRowsModal.keepImporting') }}
        </UButton>
        <UButton color="error" block @click="discard()">
          {{ $t('components.importRowsModal.discard') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
