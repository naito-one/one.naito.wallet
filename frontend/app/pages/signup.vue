<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { coercedString, runAfterRedraw } from '~/utils'
import { requestPersistence } from '~/db/database'
import { session, signup } from '~/lib/session'
import getRequestClient from '~/lib/getRequestClient'

definePageMeta({
  layout: 'logged-out',
})

const localePath = useLocalePath()
const { t } = useI18n()
const failed = useErrorToast()

if (session.value) {
  await navigateTo(localePath('/'), {
    replace: true,
  })
}

const client = getRequestClient()

const schema = computed(() =>
  z.object({
    username: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    // TODO: proper requirements
    password: coercedString.pipe(
      z.string().min(1, { error: t('validation.nonempty') }),
    ),
    // TODO: proper requirements
    confirmPassword: coercedString.pipe(
      z.string().min(1, { error: t('validation.nonempty') }),
    ),
    trusted: z.boolean(),
    readManual: z.literal<boolean>(true, { error: t('validation.mustCheck') }),
    stayInformed: z.literal<boolean>(true, {
      error: t('validation.mustCheck'),
    }),
  }),
)

type Schema = z.output<typeof schema.value>

const state = reactive<Schema>({
  username: '',
  password: '',
  confirmPassword: '',
  trusted: false,
  readManual: false,
  stayInformed: false,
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
    await signup(state.username, state.password, state.trusted)

    // asked from the submit handler, since the browser weighs a request made in a click differently from one made on load. not awaited, so a prompt doesn't hold up the redirect
    void requestPersistence()

    // TODO: store the fact that you have logged in at some point, so if you try to use the app without logging in, you get a warning
    // (non-paid users can use the app client-only without creating an account, so there is a legitimate use-case to not log in, but once you have, you probably want to log in again to continue syncing)

    await navigateTo(localePath('/'))
  } catch (e) {
    // TODO: i18n error title
    failed('Signup failed', e)
  } finally {
    busy.value = false
  }
}

async function refreshUsername() {
  try {
    state.username = ''
    const res = await client.users.generateUsername()
    state.username = res.username
  } catch (e) {
    // TODO: surface error to user
    console.error(e)
  }
}

onMounted(() => {
  void refreshUsername()
})
</script>

<template>
  <div
    class="flex h-full w-full flex-col items-center p-7 pt-16 sm:mx-auto sm:w-md"
  >
    <div class="text-highlighted flex items-center gap-2">
      <Icon
        name="material-symbols:account-balance-wallet-outline"
        class="text-4xl"
      />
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
      <h3 class="text-highlighted text-center text-xl font-medium">
        {{ $t('pages.signup.signup') }}
      </h3>
      <UFormField
        required
        :label="$t('pages.login.form.username')"
        name="username"
        class="mt-6"
      >
        <!-- TODO: make input disabled for prod -->
        <UInput
          variant="subtle"
          v-model="state.username"
          :placeholder="$t('pages.signup.form.generating')"
        >
          <template #trailing>
            <UTooltip arrow :text="$t('pages.signup.form.generate')">
              <UButton
                color="neutral"
                variant="link"
                size="sm"
                icon="material-symbols:cached-rounded"
                @click="refreshUsername"
              />
            </UTooltip>
          </template>
        </UInput>
      </UFormField>

      <UFormField
        required
        :label="$t('pages.login.form.password')"
        name="password"
        class="mt-2"
      >
        <UInput v-model="state.password" type="password" />
      </UFormField>

      <UFormField
        required
        :label="$t('pages.signup.form.confirmPassword')"
        name="confirmPassword"
        class="mt-2"
      >
        <UInput v-model="state.confirmPassword" type="password" />
      </UFormField>

      <UFormField name="readManual">
        <UCheckbox required v-model="state.readManual" size="xl" class="mt-2">
          <template #label>
            <i18n-t keypath="pages.signup.form.readManual.base" tag="span">
              <template v-slot:manual>
                <UTooltip
                  arrow
                  :text="$t('pages.signup.form.readManual.manualTooltip')"
                >
                  <ULink
                    class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
                    ><UIcon name="material-symbols:open-in-new-rounded" />
                    {{ $t('pages.signup.form.readManual.manual') }}</ULink
                  >
                </UTooltip>
              </template>
            </i18n-t>
          </template>
        </UCheckbox>
      </UFormField>

      <UFormField name="stayInformed">
        <UCheckbox required v-model="state.stayInformed" size="xl" class="mt-2">
          <template #label>
            <i18n-t keypath="pages.signup.form.stayInformed.base" tag="span">
              <template v-slot:channels>
                <UTooltip
                  arrow
                  :text="$t('pages.signup.form.stayInformed.channelsTooltip')"
                >
                  <ULink
                    class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
                    ><UIcon name="material-symbols:open-in-new-rounded" />
                    {{ $t('pages.signup.form.stayInformed.channels') }}</ULink
                  >
                </UTooltip>
              </template>
            </i18n-t>
          </template>
        </UCheckbox>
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
        $t('pages.signup.signup')
      }}</UButton>
    </UForm>

    <div class="mt-6 flex gap-2 text-center">
      <ULink class="text-primary underline" to="/login">{{
        $t('pages.signup.withAccount')
      }}</ULink>
      <ULink class="text-primary underline" to="/">{{
        $t('pages.login.noAccount')
      }}</ULink>
    </div>

    <SettingsAccessibilityHorizontal />
  </div>
</template>
