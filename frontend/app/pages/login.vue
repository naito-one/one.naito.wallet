<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { coercedString, runAfterRedraw } from '~/utils'
import { keepStorage } from '~/lib/persistence'
import { lockedSession, login, session, unlock } from '~/lib/session'
import { offlineAllowed } from '~/lib/store'

definePageMeta({
  layout: 'logged-out',
})

const { t } = useI18n()
const description = () => t('pages.login.description')
useSeoMeta({ description, ogDescription: description })
const naitoOne = useNaitoOne()
const failed = useErrorToast()
const welcome = useOpenBetaToast()
const route = useRoute()
const offlineTrialEnded = useOfflineTrialEnded()
const afterLogin = useAfterLogin()

if (session.value) {
  await navigateTo(afterLogin.value, {
    replace: true,
  })
}

const passwordSchema = usePasswordSchema()

const schema = computed(() =>
  z.object({
    username: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    password: passwordSchema.value,
    trusted: z.boolean(),
  }),
)

type Schema = z.output<typeof schema.value>

const state = reactive<Schema>({
  username: lockedSession.value?.username ?? '',
  password: '',
  trusted: false,
})

const trustForced = useForcedTrust(toRef(state, 'trusted'))
const native = import.meta.native

const busy = ref(false)
// this page is prerendered. until the app takes over the form, the browser would submit it to the server, password included
const mounted = useMounted()

async function onSubmit(event: FormSubmitEvent<Schema>) {
  if (busy.value) {
    return
  }
  busy.value = true
  failed.clear()
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    let openBetaEnd: string | null = null
    // a session that survived a reload only needs its keys back, which works offline
    if (lockedSession.value?.username === state.username) {
      await unlock(state.password)
    } else {
      openBetaEnd = await login(state.username, state.password, state.trusted)
    }

    await navigateTo(afterLogin.value)
    // after navigating, because leaving a page closes its modals. The toast waits for the modal, so they don't show at once
    void keepStorage().finally(() => welcome(openBetaEnd))
  } catch (e) {
    failed(t('pages.login.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex h-full w-full flex-col items-center p-7 sm:mx-auto sm:w-md">
    <LogoHeader />
    <UForm :schema="schema" :state="state" @submit="onSubmit" class="w-full">
      <h3 class="text-toned font-header text-center text-xl">
        {{ $t('pages.login.login') }}
      </h3>
      <UFormField
        required
        :label="$t('general.username')"
        name="username"
        class="mt-6"
      >
        <UInput v-model="state.username" />
      </UFormField>

      <UFormField
        required
        :label="$t('pages.login.form.password')"
        name="password"
        class="mt-2"
      >
        <UInput v-model="state.password" type="password" />
      </UFormField>

      <UFormField v-if="!native" name="trusted">
        <USwitch
          v-model="state.trusted"
          :disabled="trustForced"
          :description="
            trustForced ? $t('pages.login.form.trustForced') : undefined
          "
          size="xl"
          class="mt-2"
        >
          <template #label>
            {{ $t('pages.login.form.trust') }}
            <NaitoOneLink
              page="trustedDevices"
              :tooltip="$t('pages.login.form.trustTooltip')"
              >{{ $t('general.learnMore') }}</NaitoOneLink
            >
          </template>
        </USwitch>
      </UFormField>

      <UButton
        :loading="busy"
        :disabled="!mounted"
        block
        type="submit"
        class="mt-6"
        >{{ $t('pages.login.login') }}</UButton
      >
      <p class="noscript-only text-muted mt-2 text-center">
        {{ $t('general.noScript') }}
      </p>
    </UForm>

    <UButton
      color="neutral"
      variant="soft"
      block
      class="mt-2"
      :to="naitoOne('noPasswordRecovery')"
      target="_blank"
      >{{ $t('pages.login.recoveryOptions') }}</UButton
    >
    <WalletExportAll
      v-if="offlineTrialEnded"
      :label="$t('general.recoverData')"
      color="neutral"
      variant="soft"
      block
      class="mt-2"
    />

    <div class="mt-6 flex gap-2 text-center">
      <ULink
        class="text-primary underline"
        :to="{ path: '/signup', query: route.query }"
        >{{ $t('pages.login.createAccount') }}</ULink
      >
      <ULink v-if="offlineAllowed()" class="text-primary underline" to="/">{{
        $t('pages.login.noAccount')
      }}</ULink>
    </div>

    <SettingsAccessibilityHorizontal />
  </div>
</template>
