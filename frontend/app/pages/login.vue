<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { coercedString } from '~/utils'
import getRequestClient from '~/lib/getRequestClient'
import { deriveAccountKeys, resolveAccountSuite } from '~/lib/crypto/account'
import { Buffer } from 'buffer'

const session = useSession()
const client = getRequestClient()
const keys = useAccountKeys()

const localePath = useLocalePath()
const { t } = useI18n()

if (session.value && keys.value) {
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
  username: '',
  password: '',
})

const toast = useToast()
async function onSubmit(event: FormSubmitEvent<Schema>) {
  const encoder = new TextEncoder()

  try {
    const password = encoder.encode(state.password)
    const { salt, cipherSuite } = await client.users.getSalt(state.username)

    keys.value = deriveAccountKeys(
      password,
      Buffer.from(salt, 'base64'),
      resolveAccountSuite(cipherSuite),
    )

    session.value = await client.sessions.login({
      authKey: Buffer.from(keys.value.authKey).toString('base64'),
      username: state.username,
    })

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
