<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import { db } from '~/db/database'
import type * as schema from '~/db/schema'
import {
  createAccount,
  renameCurrency,
  sharedCurrencies,
  writeAccount,
  type BalanceInput,
} from '~/lib/accounts'
import { currencyDecimals } from '~/lib/currencies'
import { readDecimal, toMoney } from '~/lib/money'
import { rateBetween, rateText } from '~/lib/rates'
import {
  coercedString,
  noOpenAutoFocus,
  runAfterRedraw,
  isPositive,
  nameColor,
} from '~/utils'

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
const main = useMainCurrency()

// the name the wallet stores the chosen currency under, when the user renamed it
const renamedFrom = ref<string | null>(null)

/**
 * Whether the account's currency needs a rate to the main currency
 */
const foreign = computed(
  () =>
    Boolean(main.value) &&
    (renamedFrom.value ?? state.currency) !== main.value!.currency,
)

useTip(
  'account-rate',
  () => [
    {
      target: 'account-rate',
      title: t('components.accountFormModal.rateTip.title'),
      body: t('components.accountFormModal.rateTip.body'),
    },
  ],
  () => open.value && foreign.value,
)

const formSchema = computed(() =>
  z
    .object({
      name: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      // empty while the colour follows the name
      color: z.string(),
      // not an enum, so editing an account keeps a currency this version doesn't offer
      currency: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      rate: coercedString,
      decimals: z.number(),
      // blank means no opening balance, not zero
      balance: coercedString.pipe(
        z
          .string()
          .refine((value) => value === '' || readDecimal(value) !== null, {
            error: t('validation.number'),
          }),
      ),
      balanceDate: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
    })
    // an account in the main currency has no rate to set
    .refine(
      (fields) =>
        (renamedFrom.value ?? fields.currency) === main.value?.currency ||
        isPositive(fields.rate),
      { error: t('validation.positive'), path: ['rate'] },
    ),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>(blank())
useRevalidatedForm(state)

function blank(): Schema {
  return {
    name: '',
    color: '',
    // empty when the wallet's row isn't stored yet, until the watch below fills it
    currency: main.value?.currency ?? '',
    rate: '1',
    decimals: main.value
      ? currencyDecimals(main.value.currency, main.value.decimals)
      : 2,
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

// rate and decimals the accounts of each currency share, loaded when the form opens
const shared = ref(new Map<string, { rate: string; decimals: number }>())

/**
 * Currencies the wallet already uses, with their decimals
 */
const used = computed(
  () =>
    new Map([
      ...[...shared.value].map(
        ([currency, { decimals }]) => [currency, decimals] as const,
      ),
      ...(main.value
        ? [[main.value.currency, main.value.decimals] as const]
        : []),
    ]),
)

watch(open, async (opened) => {
  Object.assign(state, blank())
  renamedFrom.value = null
  if (props.account) {
    state.name = props.account.name
    state.color = props.account.color
    state.currency = props.account.currency
  }
  if (opened) {
    shared.value = await sharedCurrencies(props.walletId)
    state.decimals = currencyDecimals(
      state.currency,
      used.value.get(state.currency),
    )
  }
})

watch(
  () => main.value,
  (wallet) => {
    if (wallet && !state.currency) {
      state.currency = wallet.currency
      state.decimals = currencyDecimals(wallet.currency, wallet.decimals)
    }
  },
)

// prefill the rate the accounts of the chosen currency share
watch(
  [() => renamedFrom.value ?? state.currency, shared, () => main.value?.rate],
  ([currency]) => {
    const wallet = main.value
    const found = shared.value.get(currency)
    state.rate =
      wallet && found ? rateText(rateBetween(found.rate, wallet.rate)) : '1'
  },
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
      color: state.color || nameColor(state.name),
      currency: state.currency,
      rate: foreign.value ? Number(rateText(state.rate)) : 1,
      decimals: state.decimals,
    }
    const balance: BalanceInput | null =
      state.balance === ''
        ? null
        : {
            value: toMoney(state.balance, state.decimals),
            datetime: DateTime.fromISO(state.balanceDate).toJSDate(),
          }
    const account = props.account
    await db.transaction(async (tx) => {
      if (renamedFrom.value) {
        await renameCurrency(
          tx,
          props.walletId,
          renamedFrom.value,
          state.currency,
        )
      }
      await (account
        ? writeAccount(tx, account.id, input, balance)
        : createAccount(tx, props.walletId, input, balance))
    })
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
      <UForm ref="form" :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.name')" name="name">
          <UInput
            v-model="state.name"
            :autofocus="creating"
            :placeholder="$t('components.accountFormModal.namePlaceholder')"
          />
        </UFormField>

        <UFormField :label="$t('general.color')" name="color" class="mt-2">
          <ColorInput v-model="state.color" :fallback="nameColor(state.name)" />
        </UFormField>

        <UFormField
          required
          :label="$t('general.currency')"
          name="currency"
          class="mt-2"
        >
          <CurrencyInput
            v-model:currency="state.currency"
            v-model:decimals="state.decimals"
            v-model:renamed-from="renamedFrom"
            :used="used"
          />
        </UFormField>

        <UFormField
          v-if="foreign"
          required
          :label="
            $t('components.accountFormModal.rate', {
              currency: state.currency,
              main: main?.currency,
            })
          "
          :description="
            $t('components.accountFormModal.rateDescription', {
              currency: state.currency,
            })
          "
          name="rate"
          class="mt-2"
        >
          <div class="flex gap-2" data-tip="account-rate">
            <UInput
              v-model="state.rate"
              type="text"
              inputmode="decimal"
              class="grow"
            />
            <RateSearchButton
              :from="state.currency"
              :to="main?.currency ?? ''"
            />
          </div>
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
          <UInput v-model="state.balance" type="text" inputmode="decimal" />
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
          :class="{ invisible: state.balance === '' }"
        >
          <!-- invisible rather than removed, so the buttons below don't shift while the user types a balance -->
          <DateInput v-model="state.balanceDate" type="datetime-local" />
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
