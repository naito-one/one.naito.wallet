<script setup lang="ts">
import * as z from 'zod'
import * as schema from '~/db/schema'
import { updateDebt } from '~/lib/debts'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{
  /**
   * The debt being edited. Opening one is done from the record form, with "new debt" already chosen, so that a debt and the entry that opens it are one step
   */
  debt: schema.Debt
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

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
  <UModal v-model:open="open" :title="$t('general.editDebt')">
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.payee')" name="payee">
          <UInput
            v-model="state.payee"
            autofocus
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
            variant="soft"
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
