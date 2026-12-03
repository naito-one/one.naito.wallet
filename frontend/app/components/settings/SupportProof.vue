<script setup lang="ts">
import { authenticatedClient } from '~/lib/session'
import { normalizeProofCode, PROOF_CODE_LENGTH } from '~/lib/shared'
import { runAfterRedraw } from '~/utils'

const { t } = useI18n()
const toast = useToast()
const failed = useErrorToast()

const open = ref(false)
/**
 * True once the user read the warning, which shows the form in its place
 */
const warned = ref(false)
const code = ref('')
const understood = ref(false)
const busy = ref(false)

useModalHistory(open, () => !busy.value)

watch(open, (value) => {
  if (!value) {
    warned.value = false
    code.value = ''
    understood.value = false
  }
})

const complete = computed(
  () => normalizeProofCode(code.value).length === PROOF_CODE_LENGTH,
)

async function onSubmit() {
  if (busy.value || !understood.value || !complete.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    await authenticatedClient().users.proveAccount({ code: code.value })
    toast.add({
      title: t('components.settingsSupportProof.proven'),
      color: 'success',
      icon: 'material-symbols:check-rounded',
    })
    open.value = false
  } catch (e) {
    failed(t('components.settingsSupportProof.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="w-full">
    <h2 class="text-center text-2xl">
      {{ $t('components.settingsSupportProof.title') }}
    </h2>
    <UButton
      block
      color="neutral"
      variant="soft"
      class="mt-6"
      @click="open = true"
      >{{ $t('components.settingsSupportProof.open') }}</UButton
    >
    <UModal
      v-model:open="open"
      :dismissible="!busy"
      :title="$t('components.settingsSupportProof.title')"
    >
      <template #body>
        <div v-if="!warned" class="flex flex-col gap-6">
          <UAlert
            color="warning"
            variant="soft"
            icon="material-symbols:warning-outline-rounded"
            :title="$t('components.settingsSupportProof.warning.title')"
            :description="
              $t('components.settingsSupportProof.warning.description')
            "
          />
          <div class="flex gap-2">
            <UButton color="neutral" block variant="soft" @click="open = false">
              {{ $t('general.cancel') }}
            </UButton>
            <UButton color="warning" block @click="warned = true">
              {{ $t('components.settingsSupportProof.continue') }}
            </UButton>
          </div>
        </div>
        <form v-else class="flex flex-col gap-2" @submit.prevent="onSubmit">
          <UFormField
            required
            :label="$t('components.settingsSupportProof.code')"
          >
            <UInput
              v-model="code"
              autocomplete="off"
              autofocus
              :disabled="busy"
              class="w-full font-mono"
            />
          </UFormField>
          <UCheckbox
            required
            v-model="understood"
            size="xl"
            :disabled="busy"
            :label="$t('components.settingsSupportProof.understood')"
          />
          <UButton
            type="submit"
            color="warning"
            block
            :loading="busy"
            :disabled="!understood || !complete"
            class="mt-4"
            >{{ $t('components.settingsSupportProof.submit') }}</UButton
          >
        </form>
      </template>
    </UModal>
  </section>
</template>
