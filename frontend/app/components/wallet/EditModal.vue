<script setup lang="ts">
import * as z from 'zod'
import { db } from '~/db/database'
import type * as schema from '~/db/schema'
import { sharedCurrencies } from '~/lib/accounts'
import { DEFAULT_CURRENCY, standardDecimals } from '~/lib/currencies'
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

/**
 * Whether the user changes the main currency. The form then asks for its rate in the previous one
 */
const changing = computed(
  () => Boolean(wallet.value) && state.currency !== wallet.value!.currency,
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
        fields.currency === wallet.value?.currency || isPositive(fields.rate),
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
 * Currencies the wallet already uses
 */
const used = computed(() => [
  ...(wallet.value ? [wallet.value.currency] : []),
  ...shared.value.keys(),
])

watch(wallet, async (edited) => {
  state.name = edited?.name ?? ''
  state.currency = edited?.currency ?? DEFAULT_CURRENCY
  state.decimals = edited?.decimals ?? 2
  shared.value = edited ? await sharedCurrencies(edited.id) : new Map()
})

// prefill the rate and decimals from the accounts of the new main currency, if this device holds one
watch([() => state.currency, shared], ([currency]) => {
  const edited = wallet.value
  state.rate = '1'
  if (!edited || currency === edited.currency) {
    state.decimals = edited?.decimals ?? 2
    return
  }
  const found = shared.value.get(currency)
  if (found) {
    state.rate = rateText(rateBetween(found.rate, edited.rate))
  }
  state.decimals = found?.decimals ?? standardDecimals(currency)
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
    await db.transaction((tx) =>
      updateWallet(
        tx,
        edited.id,
        {
          name: state.name,
          currency: state.currency,
          decimals: state.decimals,
        },
        Number(rateText(state.rate)),
      ),
    )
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
            variant="soft"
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
