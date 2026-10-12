<script setup lang="ts">
import * as z from 'zod'
import { CURRENCIES, DEFAULT_CURRENCY } from '~/lib/accounts'
import { TRANSFERS } from '~/lib/categories'
import {
  IMPORT_FORMATS,
  MAX_IMPORT_BYTES,
  PLANNED_IMPORT_FORMATS,
  detectImport,
  importFormatLabel,
} from '~/lib/import/registry'
import {
  ImportError,
  type ImportDetection,
  type ImportFailure,
} from '~/lib/import/types'
import { createWallet, importWallet } from '~/lib/wallet'
import { coercedString, runAfterRedraw } from '~/utils'

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    currency: z.string(),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>({
  name: '',
  currency: DEFAULT_CURRENCY,
})

const currencyItems = useCurrencyItems()
// whether the user chose the currency themselves, so a chosen file doesn't overwrite what they picked
const currencyPicked = ref(false)

const file = ref<File | null>(null)
// shallow, because a detection carries the whole file as rows a `build` closure holds, which nothing on screen reads through
const detection = shallowRef<ImportDetection | null>(null)
const failure = ref<ImportFailure | null>(null)
const reading = ref(false)

function reset() {
  state.name = ''
  state.currency = DEFAULT_CURRENCY
  currencyPicked.value = false
  clear()
}

function clear() {
  file.value = null
  detection.value = null
  failure.value = null
}

watch(open, reset)

/**
 * Read the file the user chose and work out what it holds, which fills the box the dropzone is replaced by
 *
 * The name and the currency of the wallet are prefilled from the file, each only while the user hasn't said what they want, so choosing a file never takes away what they typed
 */
async function read(chosen: File | null | undefined) {
  detection.value = null
  failure.value = null
  // a read still running belongs to a file that is no longer chosen, and it leaves the flag to whoever took over
  reading.value = false
  if (!chosen) {
    return
  }
  if (chosen.size > MAX_IMPORT_BYTES) {
    failure.value = 'tooLarge'
    return
  }
  reading.value = true
  // make sure we draw the dropzone as loading before we read a file that may be megabytes of JSON
  await runAfterRedraw()
  try {
    const found = detectImport(await chosen.text())
    // the user may have chosen another file while this one was being read, and a big file finishes after a small one picked after it
    if (file.value !== chosen) {
      return
    }
    detection.value = found
    if (!state.name && found.wallet.name) {
      state.name = found.wallet.name
    }
    if (
      !currencyPicked.value &&
      found.wallet.currency &&
      (CURRENCIES as readonly string[]).includes(found.wallet.currency)
    ) {
      state.currency = found.wallet.currency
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

/**
 * The detected format, with the version behind it for a format that carries one
 */
const formatName = computed(() => {
  const found = detection.value
  if (!found) {
    return ''
  }
  const label = importFormatLabel(found.formatName)
  return found.formatVersion === null
    ? label
    : t('components.walletCreateModal.formatVersion', {
        format: label,
        version: found.formatVersion,
      })
})

/**
 * Every format on one line, the ones we don't read yet marked as such, so a user whose app is on neither list knows to ask for it
 */
const formats = computed(() =>
  [
    ...IMPORT_FORMATS.map((format) => format.label),
    ...PLANNED_IMPORT_FORMATS.map((label) =>
      t('components.walletCreateModal.plannedFormat', { format: label }),
    ),
  ].join(', '),
)

const busy = ref(false)

async function onSubmit() {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    // the record list names a transfer itself, so the wallet's transfers category is named the same way rather than in English
    const categoryNames = { [TRANSFERS]: t('general.transfer') }
    const found = detection.value
    if (found) {
      await importWallet(found, state, categoryNames)
    } else {
      await createWallet(state, categoryNames)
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
  <UModal v-model:open="open" :title="$t('general.createWallet')">
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.name')" name="name">
          <UInput v-model="state.name" autofocus />
        </UFormField>

        <UFormField
          required
          :label="$t('general.currency')"
          name="currency"
          class="mt-2"
        >
          <USelect
            v-model="state.currency"
            :items="currencyItems"
            @update:model-value="currencyPicked = true"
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
            v-if="detection"
            class="bg-elevated mt-2 flex items-center gap-3 rounded-md p-3"
          >
            <UIcon
              name="material-symbols:description-outline-rounded"
              class="text-2xl"
            />
            <div class="flex w-0 grow flex-col">
              <span class="truncate">{{ formatName }}</span>
              <span class="text-muted text-sm">{{
                $t(
                  'components.walletCreateModal.records',
                  detection.recordCount,
                )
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
          <UFileUpload
            v-else
            v-model="file"
            class="mt-2 w-full"
            accept=".json,application/json"
            :disabled="reading"
            :label="$t('components.walletCreateModal.dropzone')"
            :description="
              reading ? $t('components.walletCreateModal.reading') : undefined
            "
          />

          <p v-if="failure === 'unsupported'" class="text-error mt-2 text-sm">
            {{ $t('components.walletCreateModal.failures.unsupported') }}
            <ULink
              to="https://naito.one/support"
              target="_blank"
              class="underline"
            >
              {{ $t('components.walletCreateModal.support') }}
            </ULink>
          </p>
          <p v-else-if="failure" class="text-error mt-2 text-sm">
            {{ $t(`components.walletCreateModal.failures.${failure}`) }}
          </p>
          <p v-else class="text-muted mt-2 text-sm">
            {{ $t('components.walletCreateModal.formats', { formats }) }}
          </p>
        </div>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="soft"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton type="submit" block :loading="busy || reading">
            {{
              detection
                ? $t('components.walletCreateModal.import')
                : $t('components.walletCreateModal.create')
            }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
