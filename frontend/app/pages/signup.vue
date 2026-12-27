<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { coercedString, runAfterRedraw } from '~/utils'
import { keepStorage } from '~/lib/persistence'
import { session, signup } from '~/lib/session'
import getRequestClient from '~/lib/getRequestClient'
import { buildStore, offlineAllowed } from '~/lib/store'
import { APIError } from '~/lib/client'
import { TranslatedError } from '~/lib/errors'
import { refreshSubscription, subscription } from '~/lib/subscription'

definePageMeta({
  layout: 'logged-out',
})

const { t, localeProperties } = useI18n()
const description = () => t('pages.signup.description')
useSeoMeta({ description, ogDescription: description })
const failed = useErrorToast()
const welcome = useOpenBetaToast()
const route = useRoute()
const offlineTrialEnded = useOfflineTrialEnded()
const afterLogin = useAfterLogin()
const localePath = useLocalePath()

if (session.value) {
  await navigateTo(afterLogin.value, {
    replace: true,
  })
}

const isDev = useIsDev()

// from an invite link. The invite lets the user sign up while registration is closed, and may force the username
// this page is prerendered. Nuxt hydrates it without the query, then adds the query, so these have to be computed
const invite = computed(() =>
  typeof route.query.invite === 'string' ? route.query.invite : undefined,
)
const forcedUsername = computed(() =>
  typeof route.query.username === 'string' ? route.query.username : undefined,
)

const passwordSchema = usePasswordSchema()

const schema = computed(() =>
  z
    .object({
      username: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      password: passwordSchema.value,
      confirmPassword: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      trusted: z.boolean(),
      noRecovery: z.literal<boolean>(true, { error: '' }),
      acceptTerms: z.literal<boolean>(true, { error: '' }),
    })
    .refine((data) => data.password === data.confirmPassword, {
      path: ['confirmPassword'],
      error: t('validation.mustMatch', {
        field: t('pages.login.form.password'),
      }),
    }),
)

type Schema = z.output<typeof schema.value>

const state = reactive<Schema>({
  username: '',
  password: '',
  confirmPassword: '',
  trusted: false,
  noRecovery: false,
  acceptTerms: false,
})
useRevalidatedForm(state)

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
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    const { openBetaEnd, freeMonths } = await signup(
      state.username,
      state.password,
      state.trusted,
      invite.value,
    )

    await navigateTo(await firstPage(freeMonths))
    // after navigating, because leaving a page closes its modals. The toast waits for the modal, so they don't show at once
    void keepStorage().finally(() => welcome(openBetaEnd, freeMonths))
  } catch (e) {
    failed(t('pages.signup.failed'), withLaunchDate(e))
  } finally {
    busy.value = false
  }
}

/**
 * Format the launch date of an `openBetaFull` error in the user's language. Returns any other error unchanged
 */
function withLaunchDate(e: unknown): unknown {
  if (!(e instanceof APIError) || e.details?.i18n !== 'openBetaFull') {
    return e
  }
  return new TranslatedError('openBetaFull', e.message, {
    date: new Date(e.details.launch).toLocaleDateString(
      localeProperties.value.language,
    ),
  })
}

/**
 * Get the page to open after signup
 *
 * A new account has no paid time, so we show where to add it, unless the user came from a link to another page, the server takes no payments, or an open beta seat gave free months
 */
async function firstPage(freeMonths: number | null): Promise<string> {
  if (freeMonths !== null) {
    return afterLogin.value
  }
  // the store apps would send it to the paywall right after anyway
  if (buildStore) {
    return '/paywall'
  }
  if (route.query.redirect) {
    return afterLogin.value
  }
  try {
    await refreshSubscription()
  } catch {
    return afterLogin.value
  }
  return subscription.value?.providers.length
    ? localePath('/subscription')
    : afterLogin.value
}

const generating = ref(false)

async function refreshUsername() {
  generating.value = true
  try {
    state.username = ''
    const res = await getRequestClient().users.generateUsername()
    state.username = res.username
  } catch (e) {
    failed(t('pages.signup.generateFailed'), e)
  } finally {
    generating.value = false
  }
}

// on mount, the query may still be missing
onNuxtReady(() => {
  if (forcedUsername.value === undefined) {
    void refreshUsername()
  } else {
    state.username = forcedUsername.value
  }
})
</script>

<template>
  <div class="flex h-full w-full flex-col items-center p-7 sm:mx-auto sm:w-md">
    <LogoHeader />
    <UForm
      ref="form"
      :schema="schema"
      :state="state"
      @submit="onSubmit"
      class="w-full"
    >
      <h3 class="text-toned font-header text-center text-xl">
        {{ $t('pages.signup.signup') }}
      </h3>
      <UFormField
        required
        :label="$t('general.username')"
        :help="$t('pages.signup.form.saveUsername')"
        name="username"
        class="mt-6"
      >
        <!-- allow arbitrary usernames on dev -->
        <UInput
          variant="subtle"
          v-model="state.username"
          :placeholder="generating ? $t('pages.signup.form.generating') : ''"
          :disabled="!isDev || forcedUsername !== undefined"
        >
          <template #trailing>
            <IconButton
              :label="$t('pages.signup.form.generate')"
              :disabled="forcedUsername !== undefined"
              color="neutral"
              variant="ghost"
              size="sm"
              icon="material-symbols:cached-rounded"
              @click="refreshUsername"
            />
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

      <UFormField name="noRecovery">
        <UCheckbox required v-model="state.noRecovery" size="xl" class="mt-2">
          <template #label>
            <i18n-t
              scope="global"
              keypath="pages.signup.form.noRecovery"
              tag="span"
            >
              <template v-slot:more>
                <NaitoOneLink
                  page="noPasswordRecovery"
                  :tooltip="$t('general.noPasswordRecoveryTooltip')"
                  >{{ $t('general.learnMore') }}</NaitoOneLink
                >
              </template>
            </i18n-t>
          </template>
        </UCheckbox>
      </UFormField>

      <UFormField name="acceptTerms">
        <UCheckbox required v-model="state.acceptTerms" size="xl" class="mt-2">
          <template #label>
            <i18n-t
              scope="global"
              keypath="pages.signup.form.acceptTerms"
              tag="span"
            >
              <template v-slot:terms>
                <NaitoOneLink page="terms">{{
                  $t('general.termsOfService')
                }}</NaitoOneLink>
              </template>
              <template v-slot:privacy>
                <NaitoOneLink page="privacy">{{
                  $t('general.privacyPolicy')
                }}</NaitoOneLink>
              </template>
            </i18n-t>
          </template>
        </UCheckbox>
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
        >{{ $t('pages.signup.signup') }}</UButton
      >
      <p class="noscript-only text-muted mt-2 text-center">
        {{ $t('general.noScript') }}
      </p>
    </UForm>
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
        :to="{ path: '/login', query: route.query }"
        >{{ $t('pages.signup.withAccount') }}</ULink
      >
      <ULink v-if="offlineAllowed()" class="text-primary underline" to="/">{{
        $t('pages.login.noAccount')
      }}</ULink>
    </div>

    <SettingsAccessibilityHorizontal />
  </div>
</template>
