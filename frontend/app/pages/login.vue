<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { coercedString, runAfterRedraw } from '~/utils'
import { requestPersistence } from '~/db/database'
import { lockedSession, login, session, unlock } from '~/lib/session'

definePageMeta({
  layout: 'logged-out',
})

const localePath = useLocalePath()
const { t } = useI18n()
const toast = useToast()

if (session.value) {
  await navigateTo(localePath('/'))
}

const schema = computed(() =>
  z.object({
    username: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    password: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    trusted: z.boolean(),
  }),
)

type Schema = z.output<typeof schema.value>

const state = reactive<Schema>({
  username: lockedSession.value?.username ?? '',
  password: '',
  trusted: false,
})

const busy = ref(false)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    // a session that survived a reload only needs its keys back, which works offline
    if (lockedSession.value?.username === state.username) {
      await unlock(state.password)
    } else {
      await login(state.username, state.password, state.trusted)
    }

    // asked from the submit handler, since the browser weighs a request made in a click differently from one made on load. not awaited, so a prompt doesn't hold up the redirect
    void requestPersistence()

    // TODO: store the fact that you have logged in at some point, so if you try to use the app without logging in, you get a warning (non-paid users can use the app client-only without creating an account)

    await navigateTo(localePath('/'))
  } catch (e) {
    console.error(e)
    toast.add({
      title: 'Login failed',
      // TODO: i18n api error messages
      description: String(e),
      color: 'error',
      icon: 'i-material-symbols-error-outline',
    })
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div
    class="flex h-full w-full flex-col items-center p-7 pt-16 text-neutral-900 sm:mx-auto sm:w-md dark:text-white"
  >
    <div class="flex items-center gap-2">
      <Icon name="material-symbols:account-balance-wallet-outline" size="36" />
      <h1 class="text-3xl font-medium">{{ $t('nuxtSiteConfig.name') }}</h1>
    </div>
    <h2 class="text-muted mt-2 text-center text-lg">
      {{ $t('nuxtSiteConfig.description') }}
    </h2>
    <UForm
      :schema="schema"
      :state="state"
      @submit="onSubmit"
      class="mt-8 w-full"
    >
      <h3
        class="text-center text-xl font-medium text-neutral-900 dark:text-white"
      >
        {{ $t('pages.login.login') }}
      </h3>
      <UFormField
        required
        :label="$t('pages.login.form.username')"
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

      <UFormField name="trusted">
        <UCheckbox
          v-model="state.trusted"
          size="xl"
          :label="$t('pages.login.form.trust')"
          class="mt-2"
        />
      </UFormField>

      <UButton :loading="busy" block type="submit" class="mt-6">{{
        $t('pages.login.login')
      }}</UButton>
    </UForm>

    <UButton color="neutral" variant="soft" block class="mt-2">{{
      $t('pages.login.passwordForgotten')
    }}</UButton>

    <div class="mt-6 flex gap-2 text-center">
      <ULink class="text-primary underline" to="/signup">{{
        $t('pages.login.createAccount')
      }}</ULink>
      <ULink class="text-primary underline" to="/">{{
        $t('pages.login.noAccount')
      }}</ULink>
    </div>

    <SettingsAccessibilityHorizontal />
  </div>
</template>
