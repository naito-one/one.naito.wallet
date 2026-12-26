<script setup lang="ts">
import {
  exportedRecordCount,
  selectForExport,
  selectWholeWallet,
  walletCsvFile,
  walletExportFile,
  type ExportFormat,
} from '~/lib/export'
import { filterRange, type RecordFilter } from '~/lib/recordFilter'
import { walletContents } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletItem'
import { type ClientSyncTable, type Row } from '~/sync/registry'
import { runAfterRedraw, saveFile } from '~/utils'
import type { RadioGroupItem } from '@nuxt/ui'
import { loggedOut } from '~/lib/session'

const item = defineModel<WalletItem | null>({ required: true })

const { keptOffline, filter } = defineProps<{
  /**
   * Whether this device keeps the wallet fully downloaded
   */
  keptOffline: boolean
  /**
   * Filter of the records page. Only the records it matches are exported. Left out to export the whole wallet
   */
  filter?: RecordFilter
}>()

const { t } = useI18n()
const failed = useErrorToast()
const { completeWallet } = useWalletCompletion()

const open = useTargetModal(item)
useModalHistory(open)

const formatItems = computed(
  () =>
    [
      {
        value: 'json',
        label: t('components.walletExportModal.formats.json.label'),
        icon: 'material-symbols:database-outline',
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

const format = ref<ExportFormat>('json')

// the wallet the modal shows, kept while the closing modal fades out
const shown = shallowRef<WalletItem | null>(null)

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
  if (!target) {
    return
  }
  shown.value = target
  format.value = 'json'
  contents.value = null
  incomplete.value = false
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
  return filter
    ? selectForExport(contents.value, filter, filterRange(filter))
    : selectWholeWallet(contents.value)
})

const count = computed(() =>
  selection.value ? exportedRecordCount(selection.value) : 0,
)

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
        ? walletCsvFile(target.wallet, written, t, filter)
        : walletExportFile(target.wallet, written, filter)
    await saveFile(file)
    item.value = null
  } catch (e) {
    failed(t('components.walletExportModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t('components.walletExportModal.title')"
    @after:leave="contents = null"
  >
    <template #body>
      <UAlert
        v-if="incomplete && shown"
        color="warning"
        variant="soft"
        icon="material-symbols:warning-outline-rounded"
        class="mb-4"
        :description="
          $t('components.walletExportModal.incomplete', {
            name: shown.wallet.name,
          })
        "
      />
      <URadioGroup
        v-model="format"
        :items="formatItems"
        indicator="hidden"
        variant="card"
        :ui="{
          fieldset: 'grid sm:grid-cols-2',
          item: 'group min-w-0',
          wrapper:
            'grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-0 text-start',
          icon: 'row-span-2 size-6 bg-inverted group-has-data-[state=checked]:wallet-primary duration-150!',
        }"
        class="mb-4"
      />
      <p class="text-muted text-sm">
        {{
          $t(
            `components.walletExportModal.${format === 'csv' ? 'csvDescriptions' : 'descriptions'}.${filter ? 'filtered' : 'all'}`,
          )
        }}
      </p>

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

      <i18n-t
        scope="global"
        v-if="shown"
        :keypath="`components.walletExportModal.elsewhere.${filter ? 'all' : 'filtered'}.base`"
        tag="p"
        class="text-muted mt-4 text-sm"
      >
        <template v-slot:page>
          <ULink
            :to="
              filter
                ? { path: '/', query: { export: shown.wallet.id } }
                : `/wallets/${shown.wallet.id}/records`
            "
            class="text-primary underline"
            @click="item = null"
            >{{
              $t(
                `components.walletExportModal.elsewhere.${filter ? 'all' : 'filtered'}.page`,
              )
            }}</ULink
          >
        </template>
      </i18n-t>

      <div class="mt-6 flex gap-2">
        <UButton
          type="button"
          color="neutral"
          block
          variant="subtle"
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
