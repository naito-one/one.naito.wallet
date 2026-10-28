<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import * as schema from '~/db/schema'
import {
  createAccount,
  updateAccount,
  DEFAULT_ACCOUNT_COLOR,
  type BalanceInput,
} from '~/lib/accounts'
import { toMoney } from '~/lib/money'
import { coercedString, noOpenAutoFocus, runAfterRedraw } from '~/utils'

const props = defineProps<{
  walletId: string
  /**
   * The account being edited, or null to create one
   */
  account: schema.Account | null
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()
const failed = useErrorToast()

const creating = computed(() => props.account === null)

// new accounts default to the wallet's currency
const walletCurrency = useWalletCurrency(() => props.walletId)

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    color: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    // not an enum, so editing an account keeps a currency this version doesn't offer
    currency: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    // blank means no opening balance, not zero
    balance: coercedString.pipe(
      z
        .string()
        .refine((value) => value === '' || Number.isFinite(Number(value)), {
          error: t('validation.number'),
        }),
    ),
    balanceDate: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>(blank())

function blank(): Schema {
  return {
    name: '',
    color: DEFAULT_ACCOUNT_COLOR,
    // the modal is mounted with its page, so the currency answered long before it opens
    currency: walletCurrency.value ?? '',
    balance: '',
    balanceDate: localInput(DateTime.now()),
  }
}

/**
 * Format a moment for a `datetime-local` input, without zone or seconds
 */
function localInput(moment: DateTime) {
  return moment
    .set({ second: 0, millisecond: 0 })
    .toISO({ includeOffset: false, suppressSeconds: true })!
}

watch(open, () => {
  Object.assign(state, blank())
  if (props.account) {
    state.name = props.account.name
    state.color = props.account.color
    state.currency = props.account.currency
  }
})

const currencyItems = useCurrencyItems()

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
      name: state.name,
      color: state.color,
      currency: state.currency,
    }
    const balance: BalanceInput | null =
      state.balance === ''
        ? null
        : {
            value: toMoney(state.balance),
            datetime: DateTime.fromISO(state.balanceDate).toJSDate(),
          }
    if (props.account) {
      await updateAccount(props.account.id, input, balance)
    } else {
      await createAccount(props.walletId, input, balance)
    }
    open.value = false
  } catch (e) {
    failed(t('components.accountFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :content="creating ? undefined : noOpenAutoFocus"
    :title="creating ? $t('general.createAccount') : $t('general.editAccount')"
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.name')" name="name">
          <UInput
            v-model="state.name"
            :autofocus="creating"
            :placeholder="$t('components.accountFormModal.namePlaceholder')"
          />
        </UFormField>

        <UFormField
          required
          :label="$t('general.color')"
          name="color"
          class="mt-2"
        >
          <ColorInput v-model="state.color" />
        </UFormField>

        <UFormField
          required
          :label="$t('general.currency')"
          name="currency"
          class="mt-2"
        >
          <USelect v-model="state.currency" :items="currencyItems" />
        </UFormField>

        <UFormField
          :label="
            creating
              ? $t('components.accountFormModal.openingBalance')
              : $t('components.accountFormModal.currentBalance')
          "
          :description="
            creating
              ? $t('components.accountFormModal.openingBalanceDescription')
              : $t('components.accountFormModal.currentBalanceDescription')
          "
          name="balance"
          class="mt-2"
        >
          <UInput v-model="state.balance" type="number" step="0.01" />
        </UFormField>

        <UFormField
          :required="state.balance !== ''"
          :label="
            creating
              ? $t('components.accountFormModal.openingBalanceDate')
              : $t('components.accountFormModal.currentBalanceDate')
          "
          name="balanceDate"
          class="mt-2"
        >
          <UInput
            v-model="state.balanceDate"
            type="datetime-local"
            :disabled="state.balance === ''"
          />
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
            {{
              creating ? $t('general.createAccount') : $t('general.editAccount')
            }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
