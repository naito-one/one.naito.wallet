<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import * as schema from '~/db/schema'
import {
  createAccount,
  updateAccount,
  CURRENCIES,
  type BalanceInput,
} from '~/lib/accounts'
import { toMoney } from '~/lib/money'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{
  walletId: string
  /**
   * The account being edited, or null to create one
   */
  account: schema.Account | null
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

const creating = computed(() => props.account === null)

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    color: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    // not an enum: an account synced from another device may name a currency this version does not offer, and editing it must not silently change it
    currency: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    // a blank balance means the user is not stating one, which a number would turn into zero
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
    color: '#bf1e4e',
    currency: CURRENCIES[0],
    balance: '',
    balanceDate: localInput(DateTime.now()),
  }
}

/**
 * A moment as a `datetime-local` input writes it: no zone, no seconds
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

const currencyItems = computed(() =>
  CURRENCIES.map<{ value: string; label: string }>((currency) => ({
    value: currency,
    label: `${t(`general.currencies.${currency}`)} (${currency})`,
  })),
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
    :title="creating ? $t('general.createAccount') : $t('general.editAccount')"
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.name')" name="name">
          <UInput
            v-model="state.name"
            autofocus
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
          :label="$t('components.accountFormModal.currency')"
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
