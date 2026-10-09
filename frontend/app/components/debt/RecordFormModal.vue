<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import type { AccountWithBalance } from '~/lib/accounts'
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import * as schema from '~/db/schema'
import { CURRENCIES } from '~/lib/accounts'
import { createDebtRecord } from '~/lib/debts'
import { moneyToNumber, negateMoney, toMoney } from '~/lib/money'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{
  accounts: AccountWithBalance[]
  labels: schema.Label[]
  debt: DebtWithBalance
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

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
    accountId: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    value: z.coerce.number({ error: t('validation.number') }),
    description: coercedString,
    datetime: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    labelIds: z.array(z.string()),
  }),
)

type Schema = z.output<typeof formSchema.value>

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
    accountId: props.accounts[0]?.id ?? '',
    // what settles the debt, which is what the user is most often about to enter
    value: -moneyToNumber(props.debt.balance),
    description: props.debt.description ?? '',
    datetime: localInput(DateTime.now()),
    labelIds: [],
  }
}

const state = reactive<Schema>(blank())

/**
 * What settling the debt would take, which is the opposite of what it holds
 */
const repayment = computed(() => {
  const account = props.accounts.find(
    (account) => account.id === state.accountId,
  )
  // a debt with no record yet has no account to name a currency, so the account the user picked names it, and the first currency the app offers is the last resort
  return {
    amount: negateMoney(props.debt.balance),
    currency: props.debt.currency ?? account?.currency ?? CURRENCIES[0],
  }
})

watch(open, () => Object.assign(state, blank()))

const busy = ref(false)

async function onSubmit() {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await createDebtRecord(props.debt, {
      accountId: state.accountId,
      labelIds: state.labelIds,
      value: toMoney(state.value),
      description: state.description || null,
      datetime: DateTime.fromISO(state.datetime).toJSDate(),
    })
    open.value = false
  } catch (e) {
    failed(t('components.debtRecordFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" :title="$t('general.addRecord')">
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.account')" name="accountId">
          <USelect v-model="state.accountId" :items="accountItems" />
        </UFormField>

        <UFormField
          required
          :label="$t('general.amount')"
          name="value"
          class="mt-2"
        >
          <template #description>
            <i18n-t
              keypath="components.debtRecordFormModal.valueDescription"
              tag="span"
            >
              <template v-slot:amount>
                <Money
                  :colored="false"
                  :amount="repayment.amount"
                  :currency="repayment.currency"
                />
              </template>
            </i18n-t>
          </template>

          <UInput v-model="state.value" type="number" step="0.01" autofocus />
        </UFormField>

        <UFormField
          :label="$t('general.description')"
          name="description"
          class="mt-2"
        >
          <UInput
            v-model="state.description"
            :placeholder="
              $t('components.debtRecordFormModal.descriptionPlaceholder')
            "
          />
        </UFormField>

        <UFormField
          required
          :label="$t('general.date')"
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
            {{ $t('general.addRecord') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
