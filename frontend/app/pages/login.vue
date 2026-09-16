<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { coercedString } from '~/utils'
import { requestPersistence } from '~/db/database'
import { lockedSession, login, session, unlock } from '~/lib/session'

const localePath = useLocalePath()
const { t } = useI18n()
const toast = useToast()

if (session.value) {
  await navigateTo(localePath('/'))
}

const schema = computed(() =>
  z.object({
    username: coercedString.pipe(
      z.string().nonempty({ error: t('validation.username') }),
    ),
    // TODO: proper requirements
    password: coercedString.pipe(
      z.string().min(1, { error: t('validation.password') }),
    ),
  }),
)

type Schema = z.output<typeof schema.value>

const state = reactive<Schema>({
  username: lockedSession.value?.username ?? '',
  password: '',
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  try {
    // a session that survived a reload only needs its keys back, which works offline
    if (lockedSession.value?.username === state.username) {
      await unlock(state.password)
    } else {
      await login(state.username, state.password)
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
  }
}
</script>

<template>
  <div class="flex h-full w-full flex-col items-center gap-4 p-4">
    <UForm
      :schema="schema"
      :state="state"
      class="mt-12 space-y-4"
      @submit="onSubmit"
    >
      <UFormField label="Username" name="username">
        <UInput v-model="state.username" />
      </UFormField>

      <UFormField label="Password" name="password">
        <UInput v-model="state.password" type="password" />
      </UFormField>

      <UButton type="submit">Login</UButton>
    </UForm>
    <p>No account yet ?</p>
    <UButton :href="localePath('/signup')">Signup instead</UButton>
  </div>
</template>
