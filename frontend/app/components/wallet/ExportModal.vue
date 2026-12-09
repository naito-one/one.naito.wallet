<script setup lang="ts">
import * as schema from '~/db/schema'
import {
  exportedRecordCount,
  selectForExport,
  selectWholeWallet,
  walletCsvFile,
  walletExportFile,
  type ExportFormat,
} from '~/lib/export'
import {
  defaultRecordFilter,
  filterRange,
  type RecordFilter,
} from '~/lib/recordFilter'
import { walletContents } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletItem'
import { contentRows, type ClientSyncTable, type Row } from '~/sync/registry'
import { runAfterRedraw, saveFiles } from '~/utils'
import { type RadioGroupItem, type TabsItem } from '@nuxt/ui'
import { loggedOut } from '~/lib/session'

const item = defineModel<WalletItem | null>({ required: true })
const format = defineModel<ExportFormat>('format', { default: 'json' })

const { keptOffline } = defineProps<{
  /**
   * Whether this device keeps the wallet fully downloaded
   */
  keptOffline: boolean
}>()

const { t } = useI18n()
const failed = useErrorToast()
const { completeWallet } = useWalletCompletion()

const open = useTargetModal(item)
useModalHistory(open)

/**
 * Whether to export the whole wallet or only the filtered records
 */
const mode = ref<'all' | 'filtered'>('all')

const modeItems = computed(
  () =>
    [
      { value: 'all', label: t('components.walletExportModal.modes.all') },
      {
        value: 'filtered',
        label: t('components.walletExportModal.modes.filtered'),
      },
    ] satisfies TabsItem[],
)

const formatItems = computed(
  () =>
    [
      {
        value: 'json',
        label: t('components.walletExportModal.formats.json.label'),
        icon: 'material-symbols:data-object-rounded',
        description: t('components.walletExportModal.formats.json.description'),
      },
      {
        value: 'csv',
        label: t('components.walletExportModal.formats.csv.label'),
        icon: 'material-symbols:table-outline',
        description: t('components.walletExportModal.formats.csv.description'),
      },
    ] satisfies RadioGroupItem[],
)

const filter = ref<RecordFilter>(defaultRecordFilter())
// not debounced like the pages' queries, so exporting right after a span change exports that span
const range = computed(() => filterRange(filter.value))

// shallow, because the rows are never modified
const contents = shallowRef<Map<ClientSyncTable, Row[]> | null>(null)
const loading = ref(false)
// true once we know rows are missing and can't be downloaded
const incomplete = ref(false)

/**
 * Read every row of the wallet, for the counts and the file
 *
 * We download the rest of the wallet first if we can. Otherwise we export what we have and warn the user
 */
watch(item, async (target) => {
  mode.value = 'all'
  filter.value = defaultRecordFilter()
  contents.value = null
  incomplete.value = false
  if (!target) {
    // the next export starts on the full backup, unless the page opening it picks a format
    format.value = 'json'
    return
  }
  loading.value = true
  try {
    const whole =
      loggedOut.value || keptOffline || (await completeWallet(target))
    const read = await walletContents(target.wallet.id)
    // the user may have closed the modal or opened another wallet meanwhile
    if (item.value?.wallet.id !== target.wallet.id) {
      return
    }
    incomplete.value = !whole
    contents.value = read
  } catch (e) {
    failed(t('components.walletExportModal.failed'), e)
    item.value = null
  } finally {
    loading.value = false
  }
})

const selection = computed(() => {
  if (!contents.value) {
    return null
  }
  return mode.value === 'all'
    ? selectWholeWallet(contents.value)
    : selectForExport(contents.value, filter.value, range.value)
})

const count = computed(() =>
  selection.value ? exportedRecordCount(selection.value) : 0,
)

function named(name: 'accounts' | 'categories' | 'labels') {
  const rows = contents.value ? contentRows(contents.value, name) : []
  return [...rows].sort((a, b) =>
    (a.name as string).localeCompare(b.name as string),
  )
}

const accounts = computed(() => named('accounts') as schema.Account[])
const categories = computed(() => named('categories') as schema.Category[])
const labels = computed(() => named('labels') as schema.Label[])

function patch(fields: Partial<RecordFilter>) {
  filter.value = { ...filter.value, ...fields }
}

const busy = ref(false)

async function onExport() {
  const target = item.value
  const written = selection.value
  if (busy.value || !target || !written) {
    return
  }
  busy.value = true
  // draw the export button as loading before serializing possibly many rows
  await runAfterRedraw()
  try {
    const file =
      format.value === 'csv'
        ? walletCsvFile(target.wallet, written)
        : walletExportFile(target.wallet, written)
    await saveFiles([file])
    item.value = null
  } catch (e) {
    failed(t('components.walletExportModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal v-model:open="open" :title="$t('components.walletExportModal.title')">
    <template #body>
      <UAlert
        v-if="incomplete && item"
        color="warning"
        variant="soft"
        icon="material-symbols:warning-outline-rounded"
        class="mb-4"
        :description="
          $t('components.walletExportModal.incomplete', {
            name: item.wallet.name,
          })
        "
      />
      <URadioGroup
        v-model="format"
        :items="formatItems"
        indicator="hidden"
        variant="card"
        orientation="horizontal"
        :ui="{
          fieldset: 'grid grid-cols-2',
          item: 'group min-w-0',
          wrapper:
            'grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-0 text-start',
          icon: 'row-span-2 size-6 bg-inverted group-has-data-[state=checked]:wallet-primary duration-150!',
        }"
        class="mb-4"
      />
      <UTabs
        color="secondary"
        :content="false"
        v-model="mode"
        :items="modeItems"
        class="w-full"
      />

      <p class="text-muted mt-4 text-sm">
        {{
          format === 'csv'
            ? $t(`components.walletExportModal.csvDescriptions.${mode}`)
            : $t(`components.walletExportModal.descriptions.${mode}`)
        }}
      </p>

      <div v-if="mode === 'filtered'" class="mt-4">
        <RecordFilter
          :accounts="accounts"
          :categories="categories"
          :labels="labels"
          :filter="filter"
          :controls="['accounts', 'categories', 'labels']"
          @update="patch($event)"
        />
        <RecordSpanPicker
          inline
          all-time
          :filter="filter"
          @update="patch($event)"
        />
      </div>

      <p class="mt-4 flex items-center gap-2">
        <UIcon
          v-if="loading"
          name="material-symbols:progress-activity"
          class="animate-spin"
        />
        <span>{{
          loading
            ? $t('components.walletExportModal.counting')
            : $t('components.walletExportModal.records', count)
        }}</span>
      </p>

      <div class="mt-6 flex gap-2">
        <UButton
          type="button"
          color="neutral"
          block
          variant="soft"
          @click="item = null"
        >
          {{ $t('general.cancel') }}
        </UButton>
        <UButton
          block
          icon="material-symbols:download-rounded"
          :loading="busy || loading"
          @click="onExport()"
        >
          {{ $t('components.walletExportModal.export') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
