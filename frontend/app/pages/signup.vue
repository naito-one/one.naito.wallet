<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { coercedString } from '~/utils'
import getRequestClient from '~/lib/getRequestClient'
import { deriveAccountKeys } from '~/lib/crypto/account'
import { PRG } from '~/lib/crypto/primitives'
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
    const salt = PRG(32)

    // when registering, the cipherSuite will be the current default
    keys.value = deriveAccountKeys(password, salt)
    const { suite } = keys.value

    session.value = await client.users.signup({
      username: state.username,
      authKey: Buffer.from(keys.value.authKey).toString('base64'),
      cipherSuite: suite.cipherSuite,
      encryptionPublicKey: Buffer.from(keys.value.crypt.publicKey).toString(
        'base64',
      ),
      signingPublicKey: Buffer.from(keys.value.sign.publicKey).toString(
        'base64',
      ),
      encryptionPublicKeySignature: Buffer.from(
        suite.sign.Sign(keys.value.crypt.publicKey, keys.value.sign.secretKey),
      ).toString('base64'),
      salt: Buffer.from(salt).toString('base64'),
    })

    // TODO: store the fact that you have logged in at some point, so if you try to use the app without logging in, you get a warning
    // (non-paid users can use the app client-only without creating an account, so there is a legitimate use-case to not log in, but once you have, you probably want to log in again to continue syncing)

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

      <UButton type="submit">Signup</UButton>
    </UForm>
    <p>Already have an account ?</p>
    <UButton :href="localePath('/login')">Login instead</UButton>
  </div>
</template>
