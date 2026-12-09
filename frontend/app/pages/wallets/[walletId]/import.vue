<script setup lang="ts">
import { desc, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import type { ExportFormat } from '~/lib/export'
import { IMPORT_ACCEPT, readImportFile } from '~/lib/import/file'
import { prepareMerge } from '~/lib/import/merge'
import { ImportError, type ImportFailure } from '~/lib/import/types'
import { incomingFile } from '~/lib/incomingFile'
import { deleteWalletIfEmpty } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'
import type { ImportFile } from '~/components/import/RowsModal.vue'

definePageMeta({
  layout: 'wallet',
})

const route = useRoute()
const { t } = useI18n()
const failed = useErrorToast()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

const { items, keptOffline } = useWalletItems(t('pages.index.sharedWallet'))
const item = computed(() =>
  items.value?.find((one) => one.wallet.id === walletId.value),
)

const file = ref<File | null>(null)
const importing = shallowRef<ImportFile | null>(null)
const failure = ref<ImportFailure | null>(null)
const reading = ref(false)

/**
 * Read the chosen file: a spreadsheet to import rows from, or a wallet export to merge
 */
async function read(chosen: File | null | undefined) {
  const wallet = item.value?.wallet
  // we clear the file once read, which must not clear its failure
  if (!chosen || !wallet) {
    return
  }
  failure.value = null
  reading.value = true
  // draw the dropzone as loading before reading a possibly large file
  await runAfterRedraw()
  try {
    const read = await readImportFile(chosen)
    importing.value =
      read.kind === 'sheet'
        ? read
        : { kind: 'merge', prepared: prepareMerge(read.detection, wallet) }
  } catch (e) {
    if (e instanceof ImportError) {
      failure.value = e.reason
    } else {
      failure.value = 'malformed'
      console.warn('Could not read the chosen file', e)
    }
  } finally {
    reading.value = false
    file.value = null
  }
}

watch(file, read)

// true while the file we created this wallet for is open
const createdForFile = ref(false)

// a file another app opened with the app, for this wallet
watch(
  [incomingFile, item],
  ([incoming, current]) => {
    if (current && incoming?.target === current.wallet.id) {
      file.value = incoming.file
      createdForFile.value = Boolean(incoming.created)
      incomingFile.value = null
    }
  },
  { immediate: true },
)

// a successful import fills the wallet, so only a cancelled one leaves it empty
watch(importing, async (open) => {
  if (open || !createdForFile.value) {
    return
  }
  createdForFile.value = false
  try {
    if (await deleteWalletIfEmpty(walletId.value, item.value?.held)) {
      await navigateTo('/')
    }
  } catch (e) {
    console.warn('Could not delete the wallet created for the import', e)
  }
})

const exporting = ref<WalletItem | null>(null)
const exportFormat = ref<ExportFormat>('json')

function openExport(format: ExportFormat) {
  exportFormat.value = format
  exporting.value = item.value ?? null
}

const templates = liveIncrementalQuery(
  db
    .select()
    .from(schema.importTemplates)
    .where(not(schema.importTemplates.deleted))
    .orderBy(desc(schema.importTemplates.usedAt)),
  schema.importTemplates.id,
)

const renaming = ref<schema.ImportTemplate | null>(null)
const renamingOpen = useTargetModal(renaming)
useModalHistory(renamingOpen)
const name = ref('')

watch(renaming, (template) => {
  name.value = template?.name ?? ''
})

async function rename() {
  const template = renaming.value
  if (!template) {
    return
  }
  try {
    await db
      .update(schema.importTemplates)
      .set({ name: name.value.trim() || null })
      .where(eq(schema.importTemplates.id, template.id))
    renaming.value = null
  } catch (e) {
    failed(t('pages.wallets-walletId-import.templateFailed'), e)
  }
}

const deleting = ref<schema.ImportTemplate | null>(null)
</script>

<template>
  <div
    class="flex w-full grow flex-col gap-8 p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-import.wallets-walletId-import') }}
    </h2>

    <UAlert
      color="neutral"
      variant="soft"
      icon="material-symbols:info-outline-rounded"
    >
      <template #description>
        <i18n-t keypath="pages.wallets-walletId-import.newWallet" tag="span">
          <template v-slot:home>
            <ULink class="text-primary underline" to="/">{{
              $t('pages.wallets-walletId-import.homePage')
            }}</ULink>
          </template>
        </i18n-t>
      </template>
    </UAlert>

    <section>
      <h3 class="text-highlighted font-medium">
        {{ $t('pages.wallets-walletId-import.importTitle') }}
      </h3>
      <p class="text-muted text-sm">
        {{ $t('pages.wallets-walletId-import.importDescription') }}
      </p>
      <ImportDropzone
        v-model="file"
        class="mt-2"
        :accept="IMPORT_ACCEPT"
        :reading="reading"
        :loading="!item"
        :disabled="item?.canWrite === false"
      />
      <ImportDropzoneNote class="mt-2" :failure="failure" />
    </section>

    <section>
      <h3 class="text-highlighted font-medium">
        {{ $t('pages.wallets-walletId-import.exportTitle') }}
      </h3>
      <p class="text-muted text-sm">
        {{ $t('pages.wallets-walletId-import.exportDescription') }}
      </p>
      <div class="mt-2 flex flex-wrap gap-2">
        <UButton
          icon="material-symbols:download-rounded"
          :loading="!item"
          @click="openExport('json')"
          block
          color="neutral"
          variant="soft"
        >
          {{ $t('pages.wallets-walletId-import.exportWallet') }}
        </UButton>
      </div>
    </section>

    <section v-if="(templates.rows.value ?? []).length > 0">
      <h3 class="text-highlighted font-medium">
        {{ $t('pages.wallets-walletId-import.templatesTitle') }}
      </h3>
      <p class="text-muted text-sm">
        {{ $t('pages.wallets-walletId-import.templatesDescription') }}
      </p>
      <ul class="mt-2 flex flex-col gap-2">
        <li
          v-for="template of templates.rows.value"
          :key="template.id"
          class="bg-elevated flex rounded-md"
        >
          <span
            class="w-0 grow truncate p-4"
            :class="{ 'text-muted italic': !template.name }"
          >
            {{
              template.name ??
              $t('general.unnamedTemplate', {
                sheet: template.mapping.sheet,
              })
            }}
          </span>
          <IconButton
            :label="$t('pages.wallets-walletId-import.rename')"
            icon="material-symbols:edit-outline-rounded"
            class="w-13 justify-center"
            color="neutral"
            variant="ghost"
            @click="renaming = template"
          />
          <IconButton
            :label="$t('general.delete')"
            icon="material-symbols:delete-outline-rounded"
            class="w-13 justify-center"
            color="neutral"
            variant="ghost"
            @click="deleting = template"
          />
        </li>
      </ul>
    </section>
  </div>

  <ImportRowsModal v-if="item" v-model="importing" :wallet="item.wallet" />
  <ImportTemplateDeleteModal v-model="deleting" />
  <WalletExportModal
    v-model="exporting"
    v-model:format="exportFormat"
    :kept-offline="keptOffline.has(walletId)"
  />
  <UModal
    v-model:open="renamingOpen"
    :title="$t('pages.wallets-walletId-import.rename')"
  >
    <template #body>
      <form @submit.prevent="rename()">
        <UFormField :label="$t('general.name')">
          <UInput v-model="name" class="w-full" autofocus />
        </UFormField>
        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            variant="soft"
            block
            @click="renaming = null"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton type="submit" block>{{
            $t('pages.wallets-walletId-import.save')
          }}</UButton>
        </div>
      </form>
    </template>
  </UModal>
</template>
