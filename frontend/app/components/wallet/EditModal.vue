<script setup lang="ts">
import { eq } from 'drizzle-orm'
import * as z from 'zod'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { DEFAULT_CURRENCY } from '~/lib/accounts'
import { coercedString, noOpenAutoFocus, runAfterRedraw } from '~/utils'

const wallet = defineModel<schema.Wallet | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()

const open = useTargetModal(wallet)
useModalHistory(open)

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

watch(wallet, (edited) => {
  state.name = edited?.name ?? ''
  state.currency = edited?.currency ?? DEFAULT_CURRENCY
})

const currencyItems = useCurrencyItems()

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
    await db
      .update(schema.wallets)
      .set({ name: state.name, currency: state.currency })
      .where(eq(schema.wallets.id, edited.id))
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
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.name')" name="name">
          <UInput v-model="state.name" />
        </UFormField>

        <UFormField
          required
          :label="$t('general.currency')"
          name="currency"
          class="mt-2"
        >
          <USelect v-model="state.currency" :items="currencyItems" />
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
