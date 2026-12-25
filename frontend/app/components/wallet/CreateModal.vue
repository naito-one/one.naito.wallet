<script setup lang="ts">
import * as z from 'zod'
import {
  currencyDecimals,
  DEFAULT_CURRENCY,
  parseCurrency,
} from '~/lib/currencies'
import { CATEGORY_TEMPLATES, type CategoryTemplateName } from '~/lib/categories'
import { IMPORT_ACCEPT, readImportFile } from '~/lib/import/file'
import { importFormatLabel } from '~/lib/import/registry'
import {
  ImportError,
  type ImportDetection,
  type ImportFailure,
} from '~/lib/import/types'
import { incomingFile } from '~/lib/incomingFile'
import { db } from '~/db/database'
import { renameCurrency } from '~/lib/accounts'
import { createWallet, importWallet } from '~/lib/wallet'
import { coercedString, noOpenAutoFocus, runAfterRedraw } from '~/utils'

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()
const failed = useErrorToast()

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    currency: z.string(),
    decimals: z.number(),
  }),
)

type Schema = z.output<typeof formSchema.value>

const form = useTemplateRef('form')

const state = reactive<Schema>({
  name: '',
  currency: DEFAULT_CURRENCY,
  decimals: currencyDecimals(DEFAULT_CURRENCY, undefined),
})

// the name the file gives the chosen currency, when the user renamed it
const renamedFrom = ref<string | null>(null)

const template = ref<CategoryTemplateName>('personal')

const templateItems = computed(() =>
  CATEGORY_TEMPLATES.map((value) => ({
    value,
    label: t(`components.walletCreateModal.templates.${value}`),
  })),
)

// with a file, its format picks the template. Null when the file brings all of its categories
const shownTemplate = computed(() =>
  detection.value ? detection.value.template : template.value,
)

// whether the user picked the currency or its decimals, so a file doesn't overwrite them
const currencyPicked = ref(false)

const file = ref<File | null>(null)
// shallow, because a detection holds the whole file
const detection = shallowRef<ImportDetection | null>(null)
// a chosen spreadsheet or bank statement. The user picks its rows on the import page, once the wallet exists
const spreadsheet = shallowRef<File | null>(null)
const failure = ref<ImportFailure | null>(null)
const reading = ref(false)

/**
 * Currencies the chosen file uses, with the decimals it gives its main currency
 */
const used = computed(() => {
  const found = detection.value
  const main = found?.wallet.currency
    ? parseCurrency(found.wallet.currency, [])
    : null
  return new Map(
    (found?.currencies ?? []).map((currency) => [
      currency,
      (currency === main ? found!.wallet.decimals : null) ?? 2,
    ]),
  )
})

function reset() {
  state.name = ''
  state.currency = DEFAULT_CURRENCY
  state.decimals = currencyDecimals(DEFAULT_CURRENCY, undefined)
  template.value = 'personal'
  currencyPicked.value = false
  clear()
}

function clear() {
  // the user can only rename a currency of the file, so the rename goes with the file
  renamedFrom.value = null
  file.value = null
  detection.value = null
  spreadsheet.value = null
  failure.value = null
}

watch(open, reset)

/**
 * Read the chosen file and detect its format
 *
 * Prefills the wallet's name and currency, unless the user already set them
 */
async function read(chosen: File | null | undefined) {
  detection.value = null
  spreadsheet.value = null
  failure.value = null
  // a read still running is for a file no longer chosen
  reading.value = false
  if (!chosen) {
    return
  }
  reading.value = true
  // draw the dropzone as loading before reading a possibly large file
  await runAfterRedraw()
  try {
    const read = await readImportFile(chosen)
    // the user may have chosen another file meanwhile
    if (file.value !== chosen) {
      return
    }
    if (read.kind !== 'detection') {
      spreadsheet.value = chosen
      return
    }
    const found = read.detection
    detection.value = found
    if (!state.name && found.wallet.name) {
      state.name = found.wallet.name
      // the form only validates on input events, so we validate the prefilled name ourselves
      await form.value?.validate({ name: 'name', silent: true })
    }
    const currency =
      found.wallet.currency && parseCurrency(found.wallet.currency, [])
    if (!currencyPicked.value && currency) {
      state.currency = currency
      state.decimals = currencyDecimals(
        currency,
        found.wallet.decimals ?? undefined,
      )
    }
  } catch (e) {
    if (file.value !== chosen) {
      return
    }
    if (e instanceof ImportError) {
      failure.value = e.reason
    } else {
      failure.value = 'malformed'
      console.warn('Could not read the chosen file', e)
    }
  } finally {
    if (file.value === chosen) {
      reading.value = false
    }
  }
}

watch(file, read)

// a file another app opened with the app, for a new wallet
watch(
  () => incomingFile.value?.target,
  async (target) => {
    if (target !== 'new' || !incomingFile.value) {
      return
    }
    const received = incomingFile.value.file
    incomingFile.value = null
    open.value = true
    // after opening resets the form
    await nextTick()
    file.value = received
  },
  { immediate: true },
)

/**
 * Currencies of the file's accounts other than the main currency
 */
const otherCurrencies = computed(
  () =>
    detection.value?.currencies.filter(
      (currency) => currency !== state.currency,
    ) ?? [],
)

/**
 * Name of the detected format, with its version if it has one
 */
const formatName = computed(() => {
  const found = detection.value
  if (!found) {
    return spreadsheet.value?.name ?? ''
  }
  const label = importFormatLabel(found.formatName)
  return found.formatVersion === null
    ? label
    : t('components.walletCreateModal.formatVersion', {
        format: label,
        version: found.formatVersion,
      })
})

const busy = ref(false)

async function onSubmit() {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    const found = detection.value
    const sheet = spreadsheet.value
    if (found) {
      // the file's accounts hold the currency under the name the file gives it
      const from = renamedFrom.value
      await db.transaction(async (tx) => {
        const id = await importWallet(tx, found, {
          ...state,
          currency: from ?? state.currency,
        })
        if (from) {
          await renameCurrency(tx, id, from, state.currency)
        }
      })
    } else {
      const id = await createWallet(state, template.value)
      if (sheet) {
        // the import page opens the file once the wallet is loaded
        incomingFile.value = { file: sheet, target: id, created: true }
        await navigateTo(`/wallets/${id}/import`)
      }
    }
    open.value = false
  } catch (e) {
    failed(
      t(
        detection.value
          ? 'components.walletCreateModal.importFailed'
          : 'components.walletCreateModal.failed',
      ),
      e,
    )
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :content="noOpenAutoFocus"
    :title="$t('general.createWallet')"
  >
    <template #body>
      <UForm ref="form" :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.name')" name="name">
          <UInput v-model="state.name" />
        </UFormField>

        <UFormField
          required
          :label="$t('general.mainCurrency')"
          :description="$t('general.mainCurrencyDescription')"
          name="currency"
          class="mt-2"
        >
          <CurrencyInput
            v-model:currency="state.currency"
            v-model:decimals="state.decimals"
            v-model:renamed-from="renamedFrom"
            :used="used"
            @update:currency="currencyPicked = true"
            @update:decimals="currencyPicked = true"
          />
        </UFormField>

        <UFormField
          :label="$t('components.walletCreateModal.template')"
          :description="$t('components.walletCreateModal.templateDescription')"
          class="mt-2"
        >
          <TouchSelect
            :model-value="shownTemplate"
            :items="templateItems"
            :disabled="detection !== null"
            :placeholder="$t('components.walletCreateModal.templateFromFile')"
            class="w-full"
            @update:model-value="template = $event!"
          />
        </UFormField>

        <div class="mt-6">
          <h3 class="text-highlighted font-medium">
            {{ $t('components.walletCreateModal.importTitle') }}
          </h3>
          <p class="text-muted text-sm">
            {{ $t('components.walletCreateModal.importDescription') }}
          </p>

          <div
            v-if="detection || spreadsheet"
            class="bg-elevated mt-2 flex items-center gap-3 rounded-md p-3"
          >
            <UIcon
              name="material-symbols:description-outline-rounded"
              class="text-2xl"
            />
            <div class="flex w-0 grow flex-col">
              <span class="truncate">{{ formatName }}</span>
              <span class="text-muted text-sm">{{
                detection
                  ? $t(
                      'components.walletCreateModal.records',
                      detection.recordCount,
                    )
                  : $t('components.walletCreateModal.rowsLater')
              }}</span>
            </div>
            <IconButton
              :label="$t('components.walletCreateModal.clear')"
              icon="material-symbols:close-rounded"
              square
              color="neutral"
              variant="ghost"
              @click="clear()"
            />
          </div>
          <ImportDropzone
            v-else
            v-model="file"
            class="mt-2"
            :accept="IMPORT_ACCEPT"
            :reading="reading"
          />

          <ImportDropzoneNote class="mt-2" :failure="failure" />

          <UAlert
            v-if="otherCurrencies.length > 0"
            color="warning"
            variant="soft"
            icon="material-symbols:warning-outline-rounded"
            class="mt-2"
            :description="
              $t('general.checkRates', {
                currencies: otherCurrencies.join(', '),
              })
            "
          />
        </div>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="subtle"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton type="submit" block :loading="busy || reading">
            {{
              detection || spreadsheet
                ? $t('components.walletCreateModal.import')
                : $t('components.walletCreateModal.create')
            }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
