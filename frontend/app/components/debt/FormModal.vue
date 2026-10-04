<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { createDebt, updateDebt } from '~/lib/debts'
import { toMoney } from '~/lib/money'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{
  walletId: string
  accounts: AccountWithBalance[]
  labels: schema.Label[]
  /**
   * The debt being edited, or null to create one
   */
  debt: schema.Debt | null
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

// the record that opens a debt is only asked for while creating one. every record after it is added from the debt's own page
const creating = computed(() => props.debt === null)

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
  z.object({
    payee: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    description: coercedString,
    accountId: coercedString,
    value: z.coerce.number({ error: t('validation.number') }),
    datetime: coercedString,
    labelIds: z.array(z.string()),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>(blank())

/**
 * A moment as a `datetime-local` input writes it: no zone, no seconds
 */
function localInput(moment: DateTime) {
  return moment
    .set({ second: 0, millisecond: 0 })
    .toISO({ includeOffset: false, suppressSeconds: true })!
}

function blank(): Schema {
  return {
    payee: '',
    description: '',
    accountId: props.accounts[0]?.id ?? '',
    value: 0,
    datetime: localInput(DateTime.now()),
    labelIds: [],
  }
}

watch(open, () => {
  Object.assign(state, blank())
  if (props.debt) {
    state.payee = props.debt.payee
    state.description = props.debt.description ?? ''
  }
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
    const input = {
      payee: state.payee,
      description: state.description || null,
    }
    if (props.debt) {
      await updateDebt(props.debt, input)
    } else {
      await createDebt(props.walletId, input, {
        accountId: state.accountId,
        labelIds: state.labelIds,
        value: toMoney(state.value),
        description: state.description || null,
        datetime: DateTime.fromISO(state.datetime).toJSDate(),
      })
    }
    open.value = false
  } catch (e) {
    failed(t('components.debtFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      creating
        ? $t('components.debtFormModal.create')
        : $t('components.debtFormModal.update')
    "
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField
          required
          :label="$t('components.debtFormModal.payee')"
          name="payee"
        >
          <UInput
            v-model="state.payee"
            autofocus
            :placeholder="$t('components.debtFormModal.payeePlaceholder')"
          />
        </UFormField>

        <UFormField
          :label="$t('components.debtFormModal.description')"
          name="description"
          class="mt-2"
        >
          <UInput
            v-model="state.description"
            :placeholder="$t('components.debtFormModal.descriptionPlaceholder')"
          />
        </UFormField>

        <template v-if="creating">
          <UFormField
            required
            :label="$t('components.debtFormModal.account')"
            name="accountId"
            class="mt-2"
          >
            <USelect v-model="state.accountId" :items="accountItems" />
          </UFormField>

          <UFormField
            required
            :label="$t('components.debtFormModal.value')"
            :description="$t('components.debtFormModal.valueDescription')"
            name="value"
            class="mt-2"
          >
            <UInput v-model="state.value" type="number" step="0.01" />
          </UFormField>

          <UFormField
            required
            :label="$t('components.debtFormModal.datetime')"
            name="datetime"
            class="mt-2"
          >
            <UInput v-model="state.datetime" type="datetime-local" />
          </UFormField>

          <UFormField
            v-if="labels.length > 0"
            :label="$t('components.debtFormModal.labels')"
            name="labelIds"
            class="mt-2"
          >
            <UCheckboxGroup v-model="state.labelIds" :items="labelItems" />
          </UFormField>
        </template>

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
            {{
              creating
                ? $t('components.debtFormModal.create')
                : $t('components.debtFormModal.update')
            }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
