<script lang="ts">
import type { PreparedMerge } from '~/lib/import/merge'
import type { Sheet } from '~/lib/import/sheet'

/**
 * A file the user chose to import: a spreadsheet, a bank statement read as a sheet, or a wallet export to merge
 */
export type ImportFile =
  | { kind: 'sheet'; sheets: Sheet[] }
  | { kind: 'statement'; sheet: Sheet }
  | { kind: 'merge'; prepared: PreparedMerge }
</script>

<script setup lang="ts">
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { DateTime } from 'luxon'
import { defaultCategoryId, MISSING_PATH, TRANSFERS } from '~/lib/categories'
import {
  createCategoriser,
  createPayeeNamer,
  type Categoriser,
  type PayeeNamer,
} from '~/lib/import/categorise'
import {
  categoryExample,
  payeeExample,
  payeeNameExample,
} from '~/lib/import/examples'
import { reviewMerge, suggestMergeDecisions } from '~/lib/import/merge'
import {
  importResult,
  missingFilter,
  OUTSIDE_FILTER,
} from '~/lib/import/result'
import {
  reviewSheet,
  sheetSources,
  suggestDecisions,
  unratedCurrencies,
  writeImport,
  type Decisions,
  type ImportWallet,
  type Review,
  type ReviewedRow,
  type PickedCategory,
  type Sources,
} from '~/lib/import/review'
import {
  analyseSheet,
  readRows,
  type Layout,
  type ReadSettings,
  type SourceRow,
} from '~/lib/import/sheet'
import { STATEMENT_SETTINGS, STATEMENT_SIGNATURE } from '~/lib/import/statement'
import {
  findTemplate,
  rememberDecisions,
  rememberedDecisions,
  saveTemplate,
  sheetSignature,
  templateFits,
} from '~/lib/import/templates'
import { readDecimal } from '~/lib/money'
import { defaultRecordFilter, recordFilterQuery } from '~/lib/recordFilter'
import { session } from '~/lib/session'
import { CUSTOM } from '~/lib/spans'
import { isPositive, runAfterRedraw } from '~/utils'

const file = defineModel<ImportFile | null>({ required: true })

const { wallet } = defineProps<{ wallet: ImportWallet }>()

const { t } = useI18n()
const failed = useErrorToast()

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

type Step = 'columns' | 'mapping' | 'smart' | 'rows'

const step = ref<Step>('columns')
// a statement and a wallet export have no columns to read
const steps = computed<Step[]>(() =>
  file.value?.kind === 'sheet'
    ? ['columns', 'mapping', 'smart', 'rows']
    : ['mapping', 'smart', 'rows'],
)
const stepIndex = computed(() => steps.value.indexOf(step.value))
// steps we went past without showing them, because they needed nothing from the user. Going back to one shows it
const skipped = ref<Step[]>([])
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
const walletPayees = ref(true)
const findRecurring = ref(true)
// keys of the recurring payments the user left out
const skippedSeries = shallowRef(new Set<string>())
// how we read the sheet before the user changed anything
const layout = shallowRef<Layout | null>(null)
const categorise = shallowRef<Categoriser | null>(null)
const named = shallowRef<PayeeNamer | null>(null)
const missingId = computed(() => defaultCategoryId(wallet.idKey, MISSING_PATH))
// rate of each currency new to the wallet, as the user typed it
const rates = ref(new Map<string, string>())
const template = shallowRef<schema.ImportTemplate | null>(null)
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
  file.value?.kind === 'statement'
    ? file.value.sheet
    : file.value?.kind === 'sheet'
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
 * Learn how the wallet categorises and names its payees, once per file
 */
async function learnHistory() {
  categorise.value ??= await createCategoriser(db, wallet, true)
  named.value ??= await createPayeeNamer(db, wallet.id)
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
  skipped.value = []
  const chosen = sheet.value!
  const { layout: read, template: found } = detected ?? (await detect(chosen))
  layout.value = read
  await learnHistory()
  moneyManager.value = read.moneyManager
  settings.value = {
    header: read.header,
    roles: read.roles,
    dateOrder: read.dateOrder ?? 'dmy',
    decimal: read.decimal ?? '.',
    cleanText: true,
  }
  autoCategorise.value = true
  walletPayees.value = true
  findRecurring.value = true
  template.value = found
  if (!found) {
    step.value = 'columns'
    return
  }
  skipped.value = ['columns']
  const { mapping } = found
  await useTemplate(found, {
    header: mapping.header,
    roles: mapping.roles,
    dateOrder: mapping.dateOrder,
    decimal: mapping.decimal,
    cleanText: mapping.cleanText,
  })
}

/**
 * Read the statement with the user's template for statements, or ask for its decisions
 */
async function useStatement() {
  forgetRows()
  skipped.value = []
  await learnHistory()
  const found = await findTemplate(db, STATEMENT_SIGNATURE)
  template.value = found ?? null
  if (found) {
    // the columns of a statement are ours, so only the payee cleaning comes from the template
    await useTemplate(found, {
      ...STATEMENT_SETTINGS,
      cleanText: found.mapping.cleanText,
    })
  } else {
    settings.value = { ...STATEMENT_SETTINGS }
    autoCategorise.value = true
    walletPayees.value = true
    await toMapping()
  }
}

/**
 * Read the rows with `read` and apply the decisions remembered by `found`. The mapping step is skipped when every decision resolves in the wallet
 */
async function useTemplate(found: schema.ImportTemplate, read: ReadSettings) {
  const { mapping } = found
  settings.value = read
  autoCategorise.value = mapping.autoCategorise
  walletPayees.value = mapping.walletPayees ?? true
  findRecurring.value = mapping.findRecurring ?? true
  sourceRows.value = readRows(sheet.value!, settings.value)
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
    skipped.value.push('mapping')
    await toSmart()
  } else {
    step.value = 'mapping'
  }
}

/**
 * Returns true if the smart step has an option to show: one with an example in the sheet, or a recurring payment found
 */
function hasSmartOptions() {
  return (
    (sheet.value !== undefined &&
      (payeeExample(sheet.value, settings.value) !== null ||
        payeeNameExample(sheet.value, settings.value, named.value!) !== null ||
        categoryExample(
          sheet.value,
          settings.value,
          categorise.value!,
          missingId.value,
        ) !== null)) ||
    (review.value?.series.length ?? 0) > 0
  )
}

watch(
  file,
  async (chosen) => {
    ready.value = false
    review.value = null
    template.value = null
    findRecurring.value = true
    rates.value = new Map()
    // the wallet's history may have grown since the last file
    categorise.value = null
    named.value = null
    forgetRows()
    if (!chosen) {
      return
    }
    busy.value = true
    try {
      if (chosen.kind === 'sheet') {
        const first = await firstSheet(chosen.sheets)
        await useSheet(first.name, first.detected)
      } else if (chosen.kind === 'statement') {
        await useStatement()
      } else {
        sources.value = chosen.prepared.sources
        decisions.value = await suggestMergeDecisions(
          db,
          wallet.id,
          chosen.prepared,
        )
        step.value = 'mapping'
      }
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

const currencies = computed(() =>
  unratedCurrencies(sources.value, decisions.value, wallet, accounts.value),
)

const ratesMissing = computed(() =>
  currencies.value.some(
    (currency) => !isPositive(rates.value.get(currency) ?? ''),
  ),
)

/**
 * Review the rows, then show the smart step, or skip to the rows when it has no option to show
 */
async function toSmart() {
  await reviewRows()
  skippedSeries.value = new Set()
  skipped.value = skipped.value.filter((one) => one !== 'smart')
  if (hasSmartOptions()) {
    step.value = 'smart'
  } else {
    skipped.value.push('smart')
    step.value = 'rows'
  }
}

async function reviewRows() {
  const chosen = file.value
  if (!chosen) {
    return
  }
  const given = new Map(
    currencies.value.map((currency) => [
      currency,
      readDecimal(rates.value.get(currency) ?? '')!,
    ]),
  )
  const reviewed =
    chosen.kind !== 'merge'
      ? await reviewSheet(db, {
          wallet,
          rows: sourceRows.value,
          decisions: decisions.value,
          autoCategorise: autoCategorise.value,
          walletPayees: walletPayees.value,
          rates: given,
          unnamedAccount: t('components.importRowsModal.unnamedAccount'),
        })
      : await reviewMerge(db, chosen.prepared, decisions.value, given)
  review.value = reviewed
  // a category the previous review created has another id in this one
  picked.value = new Map(
    [...picked.value].filter(
      ([, { categoryId }]) =>
        categoryId === null ||
        rowCategories.value.some((row) => row.id === categoryId),
    ),
  )
}

// payee cleaning, payee names and automatic categories change the rows, so the review runs again
watch(
  () => [settings.value.cleanText, walletPayees.value, autoCategorise.value],
  () => {
    if (step.value === 'smart' && sheet.value) {
      advance(async () => {
        sourceRows.value = readRows(sheet.value!, settings.value)
        await reviewRows()
      })
    }
  },
)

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
  // a smart step with nothing to show stays skipped
  const empty =
    steps.value[stepIndex.value - 1] === 'smart' && !hasSmartOptions()
  const previous = steps.value[stepIndex.value - (empty ? 2 : 1)]!
  skipped.value = skipped.value.filter((one) => one !== previous)
  step.value = previous
}

// true if we filled in a step before this one from the user's import history
const filledFromHistory = computed(
  () =>
    template.value !== null &&
    skipped.value.some((one) => steps.value.indexOf(one) < stepIndex.value),
)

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

// a category the import creates is offered too. It has every field the picker reads
const rowCategories = computed(() => [
  ...categories.value,
  ...([
    ...(review.value?.created.categories.values() ?? []),
  ] as schema.Category[]),
])

const keptSeries = computed(() =>
  findRecurring.value
    ? (review.value?.series ?? []).filter(
        (one) => !skippedSeries.value.has(one.key),
      )
    : [],
)

const keptSeriesKeys = computed(
  () => new Set(keptSeries.value.map((one) => one.key)),
)

const toImport = computed(() =>
  (review.value?.rows ?? [])
    .filter((row) => checked.value.has(row.key))
    .map((row) =>
      picked.value.has(row.key)
        ? { ...row, categoryId: picked.value.get(row.key)!.categoryId }
        : row,
    ),
)

const blocker = computed(() => {
  if (step.value === 'columns' && !readsRecords.value) {
    return t('components.importRowsModal.needsColumns')
  }
  if (step.value === 'mapping' && ratesMissing.value) {
    return t('components.importRowsModal.needsRates')
  }
  return undefined
})

/**
 * Remember how this file was read, so the next file like it imports in one step
 */
async function remember() {
  const chosen = sheet.value
  if (!chosen) {
    return
  }
  const previous = template.value?.mapping
  const statement = file.value?.kind === 'statement'
  const accounts = new Map(decisions.value.accounts)
  if (statement) {
    // every statement shares one template. A remembered account for statements without one would apply to every bank's statements
    accounts.delete('')
  }
  const mapping = await rememberDecisions(
    db,
    wallet.id,
    {
      sheet: chosen.name,
      ...settings.value,
      autoCategorise: autoCategorise.value,
      walletPayees: walletPayees.value,
      findRecurring: findRecurring.value,
      accounts: previous?.accounts ?? {},
      categories: previous?.categories ?? {},
      labels: previous?.labels ?? {},
    },
    { ...decisions.value, accounts },
  )
  await saveTemplate(db, {
    // without an account, `claimLocalData` gives it to the next session
    ownerId: session.value?.userId ?? null,
    id: template.value?.id,
    signature: statement
      ? STATEMENT_SIGNATURE
      : sheetSignature(chosen, settings.value.header),
    mapping,
  })
}

async function onImport() {
  const reviewed = review.value
  if (!reviewed) {
    return
  }
  await advance(async () => {
    const rows = toImport.value
    await writeImport(db, { ...reviewed, series: keptSeries.value }, rows)
    // the rows are in, so a template we can't save doesn't fail the import
    try {
      await remember()
    } catch (e) {
      failed(t('components.importRowsModal.templateFailed'), e)
    }
    const result = summarise(rows)
    importResult.value = result
    file.value = null
    // the span of the imported records. A row dated in the future became a planned payment instead
    const days = rows
      .filter((row) => !row.planned)
      .map((row) => DateTime.fromJSDate(row.records[0]!.datetime).toISODate()!)
      .sort()
    await navigateTo({
      path: `/wallets/${wallet.id}/records`,
      query: recordFilterQuery({
        ...defaultRecordFilter(),
        // the first check the alert on the records page offers
        ...(result.missing > 0
          ? missingFilter(result)
          : result.outside > 0 && OUTSIDE_FILTER),
        ...(days.length > 0 && {
          spanIndex: CUSTOM,
          from: days[0]!,
          to: days.at(-1)!,
        }),
      }),
    })
  })
}

/**
 * Count what the import wrote, for the records page
 */
function summarise(rows: ReviewedRow[]) {
  const transfers = new Set(
    rowCategories.value
      .filter((category) => category.key === TRANSFERS)
      .map((category) => category.id),
  )
  const records = rows.filter((row) => !row.planned)
  return {
    walletId: wallet.id,
    imported: rows.length,
    missingId: missingId.value,
    missing: records.filter((row) => row.categoryId === missingId.value).length,
    outside: records.filter(
      (row) =>
        row.records.length === 1 &&
        row.records[0]!.transferId === null &&
        transfers.has(row.categoryId!),
    ).length,
  }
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
        <template v-if="step === 'columns' && sheet && layout">
          <UAlert
            v-if="moneyManager"
            color="info"
            variant="soft"
            icon="material-symbols:info-outline-rounded"
            :description="$t('components.importRowsModal.moneyManagerBackup')"
          />

          <ImportCheck
            v-model:settings="settings"
            :sheet="sheet"
            :layout="layout"
            :sheet-items="sheetItems"
            :sheet-name="sheetName"
            @sheet="advance(() => useSheet($event))"
          />
        </template>

        <ImportMapping
          v-else-if="step === 'mapping'"
          v-model="decisions"
          :sources="sources"
          :wallet-id-key="wallet.idKey"
          :accounts="accounts"
          :categories="categories"
          :labels="labels"
          v-model:rates="rates"
          :merge="file?.kind === 'merge'"
          :currencies="currencies"
          :main-currency="wallet.currency"
        />

        <div v-else-if="step === 'smart' && review" class="flex flex-col gap-6">
          <ImportSmart
            v-if="sheet && categorise && named"
            v-model:settings="settings"
            v-model:auto-categorise="autoCategorise"
            v-model:wallet-payees="walletPayees"
            :sheet="sheet"
            :categorise="categorise"
            :named="named"
            :missing-id="missingId"
            :categories="categories"
            :busy="busy"
          />
          <ImportRecurring
            v-if="review.series.length > 0"
            v-model:find-recurring="findRecurring"
            v-model:skipped="skippedSeries"
            :series="review.series"
            :rows="review.rows"
            :accounts="rowAccounts"
            :categories="rowCategories"
          />
        </div>

        <template v-else-if="step === 'rows' && review">
          <p>{{ $t('components.importRowsModal.rowsDescription') }}</p>

          <ImportRows
            v-model:checked="checked"
            v-model:picked="picked"
            :rows="review.rows"
            :accounts="rowAccounts"
            :categories="rowCategories"
            :scroller="column?.parentElement ?? null"
            :recurring="keptSeriesKeys"
          />
        </template>

        <div
          class="pointer-events-none sticky bottom-0 mt-auto flex flex-col gap-4 *:pointer-events-auto"
        >
          <!-- floats above the footer, so the content doesn't move when it comes and goes -->
          <UAlert
            v-if="blocker"
            color="error"
            variant="solid"
            icon="material-symbols:error-outline-rounded"
            :description="blocker"
            class="absolute inset-x-0 bottom-full mb-4 shadow-lg"
          />
          <UAlert
            v-if="filledFromHistory"
            color="info"
            variant="soft"
            icon="material-symbols:info-outline-rounded"
            :description="$t('components.importRowsModal.skipped')"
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
              variant="soft"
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
              :disabled="ratesMissing"
              @click="advance(toSmart)"
            >
              {{ $t('components.importRowsModal.next') }}
            </UButton>
            <UButton
              v-else-if="step === 'smart'"
              block
              :loading="busy"
              @click="step = 'rows'"
            >
              {{ $t('components.importRowsModal.next') }}
            </UButton>
            <UButton
              v-else
              block
              icon="material-symbols:upload-rounded"
              :loading="busy"
              :disabled="toImport.length === 0"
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
          variant="subtle"
          block
          @click="discarding = false"
        >
          {{ $t('components.importRowsModal.keepImporting') }}
        </UButton>
        <UButton color="error" block @click="discard()">
          {{ $t('general.discard') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
