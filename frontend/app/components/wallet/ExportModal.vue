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

const filter = ref<RecordFilter>(defaultRecordFilter())
const { range } = recordQueryInputs(() => filter.value)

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
    return
  }
  loading.value = true
  try {
    const usingOffline = !session.value && !lockedSession.value
    const whole = usingOffline || keptOffline || (await completeWallet(target))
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
  // draw the download button as loading before serializing possibly many rows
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
