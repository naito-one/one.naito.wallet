<script setup lang="ts">
import { desc, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { prepareMerge } from '~/lib/import/merge'
import { MAX_IMPORT_BYTES, detectImport } from '~/lib/import/registry'
import { readSheets } from '~/lib/import/sheet'
import { ImportError, type ImportFailure } from '~/lib/import/types'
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

const SPREADSHEET = /\.(csv|tsv|txt|xls|xlsx|ods)$/i

const file = ref<File | null>(null)
const importing = shallowRef<ImportFile | null>(null)
const failure = ref<ImportFailure | null>(null)
const reading = ref(false)

/**
 * Read the chosen file: a spreadsheet to import rows from, or a wallet export to merge
 */
async function read(chosen: File | null | undefined) {
  failure.value = null
  const wallet = item.value?.wallet
  if (!chosen || !wallet) {
    return
  }
  if (chosen.size > MAX_IMPORT_BYTES) {
    failure.value = 'tooLarge'
    file.value = null
    return
  }
  reading.value = true
  // draw the dropzone as loading before reading a possibly large file
  await runAfterRedraw()
  try {
    importing.value = SPREADSHEET.test(chosen.name)
      ? {
          kind: 'sheet',
          sheets: await readSheets(
            new Uint8Array(await chosen.arrayBuffer()),
            chosen.name,
          ),
        }
      : {
          kind: 'merge',
          prepared: prepareMerge(detectImport(await chosen.text()), wallet),
        }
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

const creating = ref(false)
const exporting = ref<WalletItem | null>(null)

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

async function remove(template: schema.ImportTemplate) {
  try {
    await db
      .update(schema.importTemplates)
      .set({ deleted: true })
      .where(eq(schema.importTemplates.id, template.id))
  } catch (e) {
    failed(t('pages.wallets-walletId-import.templateFailed'), e)
  }
}
</script>

<template>
  <div
    class="flex w-full grow flex-col gap-8 p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-import.wallets-walletId-import') }}
    </h2>

    <UAlert
      v-if="item && !item.canWrite"
      color="warning"
      variant="subtle"
      icon="material-symbols:warning-outline-rounded"
      :description="$t('pages.wallets-walletId-import.readOnly')"
    />

    <section>
      <h3 class="text-highlighted font-medium">
        {{ $t('pages.wallets-walletId-import.importTitle') }}
      </h3>
      <p class="text-muted text-sm">
        {{ $t('pages.wallets-walletId-import.importDescription') }}
      </p>
      <UFileUpload
        v-model="file"
        class="mt-2 w-full"
        accept=".csv,.tsv,.txt,.xls,.xlsx,.ods,.json,application/json"
        :disabled="reading || !item?.canWrite"
        :label="$t('pages.wallets-walletId-import.dropzone')"
        :description="
          reading ? $t('pages.wallets-walletId-import.reading') : undefined
        "
      />
      <p v-if="failure" class="text-error mt-2 text-sm">
        {{ $t(`components.walletCreateModal.failures.${failure}`) }}
      </p>
      <p class="text-muted mt-2 text-sm">
        {{ $t('pages.wallets-walletId-import.newWallet') }}
        <ULink class="underline" @click="creating = true">
          {{ $t('general.createWallet') }}
        </ULink>
      </p>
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
          :disabled="!item"
          @click="exporting = item ?? null"
        >
          {{ $t('pages.wallets-walletId-import.exportWallet') }}
        </UButton>
        <UButton
          icon="material-symbols:download-rounded"
          color="neutral"
          variant="soft"
          disabled
        >
          {{ $t('pages.wallets-walletId-import.exportCsv') }}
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
          class="bg-elevated flex items-center rounded-md"
        >
          <span
            class="w-0 grow truncate ps-4"
            :class="{ 'text-muted italic': !template.name }"
          >
            {{
              template.name ??
              $t('pages.wallets-walletId-import.unnamedTemplate', {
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
            @click="remove(template)"
          />
        </li>
      </ul>
    </section>
  </div>

  <ImportRowsModal v-if="item" v-model="importing" :wallet="item.wallet" />
  <WalletCreateModal v-model:open="creating" />
  <WalletExportModal
    v-model="exporting"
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
