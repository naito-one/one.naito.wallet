<script setup lang="ts">
import * as z from 'zod'
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import { updateDebt } from '~/lib/debts'
import { moneySign } from '~/lib/money'
import { coercedString, noOpenAutoFocus, runAfterRedraw } from '~/utils'

const props = defineProps<{
  /**
   * Debt being edited. New debts are created from the record form
   */
  debt: DebtWithBalance
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()
const failed = useErrorToast()

/**
 * Label of the payee field. Payer when the person owes me, payee otherwise
 */
const payeeLabel = computed(() =>
  t(moneySign(props.debt.balance) < 0 ? 'general.payer' : 'general.payee'),
)

const formSchema = computed(() =>
  z.object({
    payee: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    description: coercedString,
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>(blank())

function blank(): Schema {
  return {
    payee: props.debt.payee,
    description: props.debt.description ?? '',
  }
}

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
    await updateDebt(props.debt, {
      payee: state.payee,
      description: state.description || null,
    })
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
    :content="noOpenAutoFocus"
    :title="$t('general.editDebt')"
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="payeeLabel" name="payee">
          <UInput
            v-model="state.payee"
            :placeholder="$t('components.debtFormModal.payeePlaceholder')"
          />
        </UFormField>

        <UFormField
          :label="$t('general.description')"
          name="description"
          class="mt-2"
        >
          <UInput
            v-model="state.description"
            :placeholder="$t('components.debtFormModal.descriptionPlaceholder')"
          />
        </UFormField>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="subtle"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton type="submit" block :loading="busy">
            {{ $t('general.editDebt') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
