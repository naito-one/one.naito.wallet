<script setup lang="ts">
import { not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { IMPORT_ACCEPT, readImportFile } from '~/lib/import/file'
import { prepareMerge } from '~/lib/import/merge'
import { ImportError, type ImportFailure } from '~/lib/import/types'
import { incomingFile } from '~/lib/incomingFile'
import { deleteWalletIfEmpty } from '~/lib/wallet'
import { runAfterRedraw } from '~/utils'
import type { ImportFile } from '~/components/import/RowsModal.vue'

definePageMeta({
  layout: 'wallet',
})

const route = useRoute()
const { t } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

const { items } = useWalletItems(t('pages.index.sharedWallet'))
const item = computed(() =>
  items.value?.find((one) => one.wallet.id === walletId.value),
)

const file = ref<File | null>(null)
const importing = shallowRef<ImportFile | null>(null)
const failure = ref<ImportFailure | null>(null)
const reading = ref(false)

/**
 * Read the chosen file: a spreadsheet or a bank statement to import rows from, or a wallet export to merge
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
      read.kind === 'detection'
        ? { kind: 'merge', prepared: prepareMerge(read.detection, wallet) }
        : read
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

// one row is enough to know there is a history to forget
const remembered = liveIncrementalQuery(
  db
    .select({ id: schema.importTemplates.id })
    .from(schema.importTemplates)
    .where(not(schema.importTemplates.deleted))
    .limit(1),
  schema.importTemplates.id,
)
const forgetting = ref(false)
</script>

<template>
  <div
    class="flex w-full grow flex-col gap-8 p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-import.wallets-walletId-import') }}
    </h2>

    <UAlert
      color="info"
      variant="soft"
      icon="material-symbols:info-outline-rounded"
    >
      <template #description>
        <i18n-t
          scope="global"
          keypath="pages.wallets-walletId-import.newWallet"
          tag="span"
        >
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
        :disabled="item?.canWrite === false || Boolean(item?.demo)"
      />
      <p v-if="item?.demo" class="text-muted mt-2 text-sm">
        {{ $t('pages.wallets-walletId-import.demo') }}
      </p>
      <ImportDropzoneNote class="mt-2" :failure="failure" />
    </section>

    <section v-if="(remembered.rows.value ?? []).length > 0">
      <h3 class="text-highlighted font-medium">
        {{ $t('pages.wallets-walletId-import.historyTitle') }}
      </h3>
      <p class="text-muted text-sm">
        {{ $t('pages.wallets-walletId-import.historyDescription') }}
      </p>
      <UButton
        class="mt-2"
        icon="material-symbols:delete-outline-rounded"
        block
        color="neutral"
        variant="soft"
        @click="forgetting = true"
      >
        {{ $t('pages.wallets-walletId-import.forgetHistory') }}
      </UButton>
    </section>
  </div>

  <ImportRowsModal v-if="item" v-model="importing" :wallet="item.wallet" />
  <ImportHistoryModal v-model="forgetting" />
</template>
