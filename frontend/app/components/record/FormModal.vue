<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import {
  isTransfer,
  recordCategories,
  recordCategory,
  TRANSFERS,
} from '~/lib/categories'
import { toMoney } from '~/lib/money'
import {
  createRecord,
  createTransfer,
  deleteRecord,
  updateRecord,
} from '~/lib/records'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  /**
   * The record being edited, or null to create one
   */
  record: schema.Record | null
  /**
   * The labels the edited record carries
   */
  recordLabels: schema.Label[]
  /**
   * Whether a new record is the two halves of a transfer rather than one record
   */
  createTransfer?: boolean
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

const categoriesById = computed(
  () => new Map(props.categories.map((category) => [category.id, category])),
)

// a record already in the wallet's `transfers` category stays a transfer, and a new record is only a transfer when the caller asked for it
const transfer = computed(() =>
  props.record
    ? isTransfer(
        categoriesById.value.get(props.record.categoryId),
        props.record.transferId,
      )
    : Boolean(props.createTransfer),
)
// a debt's record is written by the debt, so what belongs to the debt is read-only here
const fromDebt = computed(() => Boolean(props.record?.debtId))

const accountItems = computed(() =>
  props.accounts.map((account) => ({
    value: account.id,
    label: account.name,
  })),
)
const labelItems = computed(() =>
  props.labels.map((label) => ({ value: label.id, label: label.name })),
)

const formSchema = computed(() =>
  z
    .object({
      accountId: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      toAccountId: coercedString,
      // a transfer's category is decided for the user, so the field is hidden and nothing is asked of it
      categoryId: transfer.value
        ? z.string().nullable()
        : coercedString.pipe(
            z.string().nonempty({ error: t('validation.nonempty') }),
          ),
      value: z.coerce.number({ error: t('validation.number') }),
      payee: coercedString,
      description: coercedString,
      datetime: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      labelIds: z.array(z.string()),
    })
    .refine(
      (fields) =>
        !transfer.value ||
        Boolean(props.record) ||
        fields.accountId !== fields.toAccountId,
      {
        error: t('components.recordFormModal.sameAccount'),
        path: ['toAccountId'],
      },
    ),
)

interface FormState {
  accountId: string
  toAccountId: string
  categoryId: string | null
  value: number
  payee: string
  description: string
  datetime: string
  labelIds: string[]
}

const state = reactive<FormState>(blank())

/**
 * A moment as a `datetime-local` input writes it: no zone, no seconds
 */
function localInput(moment: DateTime) {
  return moment
    .set({ second: 0, millisecond: 0 })
    .toISO({ includeOffset: false, suppressSeconds: true })!
}

function blank(): FormState {
  return {
    accountId: props.accounts[0]?.id ?? '',
    toAccountId: props.accounts[1]?.id ?? '',
    categoryId: null,
    value: 0,
    payee: '',
    description: '',
    datetime: localInput(DateTime.now()),
    labelIds: [],
  }
}

watch(open, () => {
  Object.assign(state, blank())
  const record = props.record
  if (!record) {
    return
  }
  state.accountId = record.accountId
  state.categoryId = record.categoryId
  // the sign the user sees is the one stored: on a transfer it says which half they opened, and editing the amount keeps the money moving the same way
  state.value = parseFloat(record.value)
  state.payee = record.payee ?? ''
  state.description = record.description ?? ''
  state.datetime = localInput(DateTime.fromJSDate(record.datetime))
  state.labelIds = props.recordLabels.map((label) => label.id)
})

/**
 * The category both halves of a transfer carry, which the user does not choose
 */
const transfersCategory = computed(
  () => props.categories.find((category) => category.key === TRANSFERS)?.id,
)

/**
 * The categories the picker offers, which leaves out the one that would make the record a transfer
 */
const chosenCategories = computed(() => recordCategories(props.categories))

const busy = ref(false)
const confirmingDelete = ref(false)

async function onSubmit() {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    const categoryId = recordCategory({
      transfer: transfer.value,
      stored: props.record?.categoryId ?? null,
      transfers: transfersCategory.value,
      chosen: state.categoryId,
    })
    if (!categoryId) {
      throw new Error('No category to store the record under')
    }
    const input = {
      accountId: state.accountId,
      categoryId,
      labelIds: state.labelIds,
      value: toMoney(state.value),
      payee: state.payee || null,
      description: state.description || null,
      datetime: DateTime.fromISO(state.datetime).toJSDate(),
    }
    if (props.record) {
      await updateRecord(props.record, input)
    } else if (props.createTransfer) {
      await createTransfer(input, state.toAccountId)
    } else {
      await createRecord(input)
    }
    open.value = false
  } catch (e) {
    failed(t('components.recordFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}

async function onDelete() {
  if (!props.record || busy.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    await deleteRecord(props.record)
    confirmingDelete.value = false
    open.value = false
  } catch (e) {
    failed(t('components.recordFormModal.deleteFailed'), e)
  } finally {
    busy.value = false
  }
}

const title = computed(() => {
  if (props.record) {
    return t('general.editRecord')
  }
  return transfer.value
    ? t('general.createTransfer')
    : t('general.createRecord')
})
</script>

<template>
  <UModal v-model:open="open" :title="title">
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField
          required
          :label="
            transfer
              ? $t('components.recordFormModal.fromAccount')
              : $t('general.account')
          "
          name="accountId"
        >
          <USelect v-model="state.accountId" :items="accountItems" />
        </UFormField>

        <UFormField
          v-if="transfer && !record"
          required
          :label="$t('components.recordFormModal.toAccount')"
          name="toAccountId"
          class="mt-2"
        >
          <USelect v-model="state.toAccountId" :items="accountItems" />
        </UFormField>

        <UFormField
          v-if="!transfer"
          required
          :label="$t('components.recordFormModal.category')"
          name="categoryId"
          class="mt-2"
        >
          <CategoryPicker
            v-model="state.categoryId"
            :categories="chosenCategories"
            :disabled="fromDebt"
          />
        </UFormField>

        <UFormField
          required
          :label="$t('general.amount')"
          name="value"
          class="mt-2"
        >
          <UInput v-model="state.value" type="number" step="0.01" autofocus />
        </UFormField>

        <UFormField :label="$t('general.payee')" name="payee" class="mt-2">
          <UInput
            v-model="state.payee"
            :disabled="fromDebt"
            :placeholder="$t('components.recordFormModal.payeePlaceholder')"
          />
        </UFormField>

        <UFormField
          :label="$t('general.description')"
          name="description"
          class="mt-2"
        >
          <UInput
            v-model="state.description"
            :placeholder="
              $t('components.recordFormModal.descriptionPlaceholder')
            "
          />
        </UFormField>

        <UFormField
          required
          :label="$t('components.recordFormModal.datetime')"
          name="datetime"
          class="mt-2"
        >
          <UInput v-model="state.datetime" type="datetime-local" />
        </UFormField>

        <UFormField
          v-if="labels.length > 0"
          :label="$t('general.labels')"
          name="labelIds"
          class="mt-2"
        >
          <UCheckboxGroup v-model="state.labelIds" :items="labelItems" />
        </UFormField>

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
          <UButton type="submit" block :loading="busy">
            {{ title }}
          </UButton>
        </div>

        <UButton
          v-if="record"
          type="button"
          color="error"
          variant="ghost"
          block
          icon="material-symbols:delete-outline-rounded"
          class="mt-2"
          @click="confirmingDelete = true"
        >
          {{ $t('components.recordFormModal.delete') }}
        </UButton>
      </UForm>
    </template>
  </UModal>

  <UModal
    v-model:open="confirmingDelete"
    :title="$t('components.recordFormModal.delete')"
  >
    <template #body>
      <p>
        {{
          transfer
            ? $t('components.recordFormModal.deleteTransferWarning')
            : $t('components.recordFormModal.deleteWarning')
        }}
      </p>
      <div class="mt-6 flex gap-2">
        <UButton
          color="neutral"
          block
          variant="soft"
          @click="confirmingDelete = false"
        >
          {{ $t('general.cancel') }}
        </UButton>
        <UButton color="error" block :loading="busy" @click="onDelete">
          {{ $t('components.recordFormModal.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
