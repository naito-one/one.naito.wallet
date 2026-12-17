<script setup lang="ts">
import z from 'zod'
import { lockedSession, unlock, unlockingFromDevice } from '~/lib/session'
import { runAfterRedraw } from '~/utils'
const localePath = useLocalePath()
const route = useRoute()
const failed = useErrorToast()
const { onLogout } = useLogout()
const { t } = useI18n()

/**
 * Routes on which we don't show the unlock modal
 */
const ignoredRoutes = [localePath('/login'), localePath('/signup')]

const showUnlock = computed(
  () =>
    lockedSession.value !== null &&
    !unlockingFromDevice.value &&
    !ignoredRoutes.includes(route.path),
)

const passwordInput = useTemplateRef('passwordInput')

const passwordSchema = usePasswordSchema()

const schema = computed(() =>
  z.object({
    password: passwordSchema.value,
  }),
)

type Schema = z.output<typeof schema.value>

const state = reactive<Schema>({
  password: '',
})

const busy = ref(false)

async function onSubmit() {
  if (busy.value) {
    return
  }
  busy.value = true
  failed.clear()
  await runAfterRedraw()
  try {
    await unlock(state.password)
  } catch (e) {
    failed(t('components.unlockModal.failed'), e)
    runAfterRedraw().then(() => passwordInput.value?.inputRef?.focus())
  } finally {
    busy.value = false
    state.password = ''
  }
}
</script>
<template>
  <!-- no `useModalHistory`: the user can't dismiss it, so Back acts on the page under it -->
  <UModal
    :open="showUnlock"
    :dismissible="false"
    :close="false"
    :title="$t('components.unlockModal.unlock')"
  >
    <template #actions>
      <UTooltip :text="$t('components.unlockModal.recoverTooltip')">
        <WalletExportAll
          :label="$t('general.recoverData')"
          :disabled="busy"
          color="neutral"
          variant="soft"
          class="ml-auto"
        />
      </UTooltip>
    </template>
    <template #body>
      <UForm :schema="schema" :state="state" @submit="onSubmit" class="w-full">
        <UFormField
          required
          :label="
            $t('components.unlockModal.password', {
              username: lockedSession?.username,
            })
          "
          name="password"
        >
          <!-- unlike other forms, we focus the field on open, so a password manager offers to fill it at once -->
          <UInput
            autofocus
            ref="passwordInput"
            v-model="state.password"
            type="password"
          />
        </UFormField>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            variant="soft"
            @click="onLogout"
            class="shrink-0"
            >{{ $t('general.logout') }}</UButton
          >
          <UButton type="submit" block :loading="busy">
            {{ $t('components.unlockModal.unlock') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
