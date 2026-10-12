<script setup lang="ts">
import * as schema from '~/db/schema'
import {
  downloadWalletExport,
  exportedRecordCount,
  selectForExport,
  selectWholeWallet,
} from '~/lib/export'
import {
  defaultRecordFilter,
  recordQueryInputs,
  type RecordFilter,
} from '~/lib/recordFilter'
import { walletContents } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletItem'
import { contentRows, type ClientSyncTable, type Row } from '~/sync/registry'
import { runAfterRedraw } from '~/utils'
import { type TabsItem } from '@nuxt/ui'
import { lockedSession, session } from '~/lib/session'

const item = defineModel<WalletItem | null>({ required: true })

const { keptOffline } = defineProps<{
  /**
   * True when this device keeps every row of the wallet downloaded, so nothing of it is outstanding
   */
  keptOffline: boolean
}>()

const { t } = useI18n()
const failed = useErrorToast()
const { completeWallet } = useWalletCompletion()

const open = useTargetModal(item)

/**
 * Whether the file holds the whole wallet or only what the filter below narrows it to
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

const filter = ref<RecordFilter>(defaultRecordFilter())
const { range } = recordQueryInputs(() => filter.value)

// shallow, since the rows are read whole and never written through
const contents = shallowRef<Map<ClientSyncTable, Row[]> | null>(null)
const loading = ref(false)
// true once we know rows of the wallet are missing here and no waiting will bring them, which the file would be written without
const incomplete = ref(false)

/**
 * Read every row of the wallet once, which both the count on screen and the file are worked out from
 *
 * The wallet's streams are given a chance to catch up first, so a file holds what the server has rather than only what this device had downloaded. When they can't, the export still writes what is stored here, and says so: the user asked for a file, and the one it can write is better than none
 */
watch(item, async (target) => {
  mode.value = 'all'
  filter.value = defaultRecordFilter()
  contents.value = null
  incomplete.value = false
  if (!target) {
    return
  }
  loading.value = true
  try {
    const usingOffline = !session.value && !lockedSession.value
    const whole = usingOffline || keptOffline || (await completeWallet(target))
    const read = await walletContents(target.wallet.id)
    // the user may have closed the modal, or opened it on another wallet, while the streams caught up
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

const spanIndex = computed({
  get: () => filter.value.spanIndex,
  set: (next) => patch({ spanIndex: next, page: 0 }),
})

const page = computed({
  get: () => filter.value.page,
  set: (next) => patch({ page: next }),
})

function patch(fields: Partial<RecordFilter>) {
  filter.value = { ...filter.value, ...fields }
}

const busy = ref(false)

async function onDownload() {
  const target = item.value
  const written = selection.value
  if (busy.value || !target || !written) {
    return
  }
  busy.value = true
  // make sure we draw the download button as loading before we serialise what may be megabytes of rows
  await runAfterRedraw()
  try {
    downloadWalletExport(target.wallet, written)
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
        variant="subtle"
        icon="material-symbols:warning-outline-rounded"
        class="mb-4"
        :description="
          $t('components.walletExportModal.incomplete', {
            name: item.wallet.name,
          })
        "
      />
      <UTabs
        color="secondary"
        :content="false"
        v-model="mode"
        :items="modeItems"
        class="w-full"
      />

      <p class="text-muted mt-4 text-sm">
        {{ $t(`components.walletExportModal.descriptions.${mode}`) }}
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
          v-model:span-index="spanIndex"
          v-model:page="page"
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
          @click="onDownload()"
        >
          {{ $t('components.walletExportModal.download') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
