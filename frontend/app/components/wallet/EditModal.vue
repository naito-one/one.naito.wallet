<script setup lang="ts">
import * as z from 'zod'
import { db } from '~/db/database'
import type * as schema from '~/db/schema'
import { renameCurrency, sharedCurrencies } from '~/lib/accounts'
import { currencyDecimals, DEFAULT_CURRENCY } from '~/lib/currencies'
import { rateBetween, rateText } from '~/lib/rates'
import { updateWallet } from '~/lib/wallet'
import {
  coercedString,
  noOpenAutoFocus,
  runAfterRedraw,
  isPositive,
} from '~/utils'

const wallet = defineModel<schema.Wallet | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()

const open = useTargetModal(wallet)
useModalHistory(open)

// the name the wallet stores the chosen currency under, when the user renamed it
const renamedFrom = ref<string | null>(null)

/**
 * Whether the user changes the main currency. The form then asks for its rate in the previous one
 */
const changing = computed(
  () =>
    Boolean(wallet.value) &&
    (renamedFrom.value ?? state.currency) !== wallet.value!.currency,
)

const formSchema = computed(() =>
  z
    .object({
      name: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      currency: z.string(),
      decimals: z.number(),
      rate: coercedString,
    })
    // keeping the main currency needs no rate
    .refine(
      (fields) =>
        (renamedFrom.value ?? fields.currency) === wallet.value?.currency ||
        isPositive(fields.rate),
      { error: t('validation.positive'), path: ['rate'] },
    ),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>({
  name: '',
  currency: DEFAULT_CURRENCY,
  decimals: 2,
  rate: '1',
})
useRevalidatedForm(state)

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
      ...(wallet.value
        ? [[wallet.value.currency, wallet.value.decimals] as const]
        : []),
    ]),
)

watch(wallet, async (edited) => {
  state.name = edited?.name ?? ''
  state.currency = edited?.currency ?? DEFAULT_CURRENCY
  state.decimals = edited
    ? currencyDecimals(edited.currency, edited.decimals)
    : 2
  renamedFrom.value = null
  shared.value = edited ? await sharedCurrencies(edited.id) : new Map()
})

// prefill the rate from the accounts of the new main currency, if this device holds one
watch([() => renamedFrom.value ?? state.currency, shared], ([currency]) => {
  const edited = wallet.value
  const found = shared.value.get(currency)
  state.rate =
    edited && changing.value && found
      ? rateText(rateBetween(found.rate, edited.rate))
      : '1'
})

const busy = ref(false)

async function onSubmit() {
  const edited = wallet.value
  if (busy.value || !edited) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await db.transaction(async (tx) => {
      if (renamedFrom.value) {
        await renameCurrency(tx, edited.id, renamedFrom.value, state.currency)
      }
      await updateWallet(
        tx,
        edited.id,
        {
          name: state.name,
          currency: state.currency,
          decimals: state.decimals,
        },
        Number(rateText(state.rate)),
      )
    })
    wallet.value = null
  } catch (e) {
    failed(t('components.walletEditModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :content="noOpenAutoFocus"
    :title="$t('components.walletEditModal.title')"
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
          />
        </UFormField>

        <UFormField
          v-if="changing"
          required
          :label="
            $t('components.walletEditModal.rate', {
              currency: state.currency,
              previous: wallet?.currency,
            })
          "
          name="rate"
          class="mt-2"
        >
          <div class="flex gap-2">
            <UInput
              v-model="state.rate"
              type="text"
              inputmode="decimal"
              class="grow"
            />
            <RateSearchButton
              :from="state.currency"
              :to="wallet?.currency ?? ''"
            />
          </div>
        </UFormField>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="subtle"
            @click="wallet = null"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton type="submit" block :loading="busy">
            {{ $t('components.walletEditModal.save') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
