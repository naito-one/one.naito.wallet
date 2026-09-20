<script setup lang="ts">
import * as z from 'zod'
import { createWallet } from '~/lib/wallet'
import { coercedString, runAfterRedraw } from '~/utils'

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>({
  name: '',
})

watch(open, () => {
  state.name = ''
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
    await createWallet(state.name)
    open.value = false
  } catch (e) {
    failed(t('components.walletCreateModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal v-model:open="open" :title="$t('components.walletCreateModal.title')">
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField
          required
          :label="$t('components.walletCreateModal.name')"
          name="name"
        >
          <UInput v-model="state.name" autofocus />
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
            {{ $t('components.walletCreateModal.create') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
