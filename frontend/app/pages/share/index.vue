<script setup lang="ts">
import * as schema from '~/db/schema'
import { GREETING_NICKNAME_MAX_LENGTH } from '~/lib/crypto/greeting'
import { greetingLink, lockedSession, loggedOut, session } from '~/lib/session'
import type { ApiKey } from '~/lib/apiKeys'
import { preferences, setPreferences } from '~/lib/preferences'
import { appOrigin } from '~/lib/origins'
import { unpaid } from '~/lib/subscription'
import { runAfterRedraw } from '~/utils'

const { t } = useI18n()
const localePath = useLocalePath()
const { $sync } = useNuxtApp()

const openGreetingModal = ref(false)
const openScanModal = ref(false)
const busyCreatingLink = ref(false)

const { items, peers, queries } = useWalletItems(t('pages.index.sharedWallet'))

const checks = usePeerChecks(peers)

const loading = useFirstSync(['known_users'], queries.knownUsers)
// forgetting reads every wallet and grant, so they must be fully synced
const walletsLoading = useFirstSync(
  ['wallets', 'wallet_grants_issued', 'wallet_grants_held'],
  queries.wallets,
  queries.grants,
)
const defaultNickname = computed(
  () => (session.value ?? lockedSession.value)?.username ?? '',
)
const nickname = ref('')
const link = ref('')
const forgetting = ref<schema.KnownUser | null>(null)

/**
 * The peer whose new keys the user just verified on the greeting page
 */
const rekeying = ref<schema.KnownUser | null>(null)

const { keys: apiKeys, failed: apiKeysFailed, load: loadApiKeys } = useApiKeys()
const explainingApi = ref(false)
/**
 * The keys being revoked by turning API access off
 */
const revokingApi = ref<ApiKey[] | null>(null)

// turning API access on goes through the modal explaining it, and turning it off revokes every key
function onApiSwitch(value: boolean) {
  if (value) {
    explainingApi.value = true
  } else if (apiKeys.value?.length) {
    revokingApi.value = apiKeys.value
  } else {
    setPreferences({ apiAccess: false })
  }
}

async function onApiRevoked() {
  setPreferences({ apiAccess: false })
  await loadApiKeys()
}
const verified = useRoute().query.verified
if (typeof verified === 'string') {
  // checking a grant needs the unlocked keys
  void until(
    () => session.value && peers.value.find((p) => p.userId === verified),
  )
    .toBeTruthy()
    .then((peer) => {
      rekeying.value = peer || null
    })
}

async function createLink() {
  if (busyCreatingLink.value) {
    return
  }
  busyCreatingLink.value = true
  await runAfterRedraw()
  const url = new URL(localePath('/greeting'), appOrigin())
  url.hash = greetingLink(nickname.value || defaultNickname.value)
  link.value = url.toString()
  nickname.value = ''
  busyCreatingLink.value = false
  openGreetingModal.value = true
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <section class="w-full">
      <h2 class="text-center text-2xl">
        {{ $t('pages.share.greetingLink.title') }}
      </h2>
      <h3 class="text-muted mt-2 text-center text-lg">
        {{ $t('pages.share.greetingLink.description') }}
      </h3>
      <form class="mt-6" @submit.prevent="createLink">
        <UFormField
          :label="$t('pages.share.greetingLink.nickname')"
          :description="$t('pages.share.greetingLink.hint')"
          name="nickname"
        >
          <div class="xs:flex-row xs:items-end flex flex-col gap-2">
            <UInput
              v-model="nickname"
              :maxlength="GREETING_NICKNAME_MAX_LENGTH"
              :placeholder="defaultNickname"
              :disabled="loggedOut"
              class="grow"
            />
            <UTooltip
              arrow
              :text="$t('pages.share.greetingLink.createTooltip')"
            >
              <UButton
                :loading="busyCreatingLink"
                :disabled="loggedOut || unpaid"
                type="submit"
                leading-icon="material-symbols:ar-stickers-outline"
                class="shrink-0"
                :ui="{ base: 'justify-center' }"
                >{{ $t('pages.share.greetingLink.create') }}</UButton
              >
            </UTooltip>
          </div>
        </UFormField>
      </form>
    </section>

    <section class="mt-12 w-full">
      <h2 class="text-center text-2xl">
        {{ $t('pages.share.knownUsers.title') }}
      </h2>
      <h3 class="text-muted mt-2 mb-6 text-center text-lg">
        {{ $t('pages.share.knownUsers.description') }}
      </h3>

      <ul class="mt-8 flex w-full flex-col gap-2">
        <li
          v-if="loading && peers.length === 0"
          class="bg-elevated flex animate-pulse items-center rounded-md"
        >
          <div class="my-2 ms-4 me-auto flex h-10 items-center justify-center">
            <div class="bg-muted h-4 w-24 rounded-full"></div>
          </div>

          <div class="my-2 me-1 flex h-10 items-center justify-center">
            <div class="bg-muted size-7 rounded-md"></div>
          </div>
          <div class="my-2 me-1 flex h-10 items-center justify-center">
            <div class="bg-muted h-7 w-22 rounded-md"></div>
          </div>
          <div class="mx-4 my-2 flex h-10 w-5 items-center justify-center">
            <div class="bg-muted size-4 rounded-xs"></div>
          </div>
        </li>

        <li
          v-if="!loading && peers.length === 0"
          class="text-muted flex h-14 items-center justify-center italic"
        >
          <p class="text-center">{{ $t('pages.share.knownUsers.empty') }}</p>
        </li>

        <li v-for="peer of peers" :key="peer.id">
          <ShareKnownUser :peer="peer" :check="checks.get(peer.id)">
            <IconButton
              :label="$t('general.forget')"
              color="neutral"
              variant="ghost"
              class="w-13 justify-center rounded-none rounded-e-md"
              icon="material-symbols:delete-outline-rounded"
              @click="forgetting = peer"
            />
          </ShareKnownUser>
        </li>
      </ul>

      <UTooltip arrow :text="$t('pages.share.knownUsers.scanTooltip')">
        <UButton
          leading-icon="material-symbols:qr-code-rounded"
          block
          class="mt-6"
          :disabled="loggedOut || unpaid"
          @click="openScanModal = true"
        >
          {{ $t('pages.share.knownUsers.scan') }}
        </UButton>
      </UTooltip>
    </section>

    <section class="mt-12 w-full">
      <h2 class="text-center text-2xl">
        {{ $t('pages.share.apiAccess.title') }}
      </h2>
      <h3 class="text-muted mt-2 mb-6 text-center text-lg">
        {{ $t('pages.share.apiAccess.description') }}
      </h3>
      <div class="flex items-center gap-4">
        <!-- the span takes the taps a disabled switch ignores, so they open the tooltip -->
        <TapTooltip
          arrow
          :text="
            $sync.status.online
              ? $t('pages.share.apiAccess.enable')
              : $t('general.unavailableOffline')
          "
        >
          <span class="flex">
            <USwitch
              size="xl"
              :aria-label="$t('pages.share.apiAccess.enable')"
              :model-value="preferences.apiAccess"
              :loading="
                $sync.status.online &&
                !loggedOut &&
                apiKeys === null &&
                !apiKeysFailed
              "
              :disabled="!$sync.status.online || apiKeysFailed || loggedOut"
              :ui="{ base: 'disabled:pointer-events-none' }"
              @update:model-value="onApiSwitch"
            />
          </span>
        </TapTooltip>
        <CountChip :count="apiKeys?.length ?? null" edge class="grow">
          <UButton
            :to="localePath('/share/api')"
            leading-icon="material-symbols:webhook-rounded"
            color="neutral"
            variant="soft"
            block
            :disabled="!preferences.apiAccess"
          >
            {{ $t('pages.share.apiAccess.manage') }}
          </UButton>
        </CountChip>
      </div>
    </section>
  </div>
  <ShareGreetingModal :link="link" v-model="openGreetingModal" />
  <ShareScanModal v-model="openScanModal" />
  <ShareRekeyModal
    v-model="rekeying"
    :items="items"
    :peers="peers"
    :loading="walletsLoading"
  />
  <ShareApiAccessModal
    v-model:open="explainingApi"
    @confirm="setPreferences({ apiAccess: true })"
  />
  <ApiKeyRevokeModal
    v-model="revokingApi"
    :items="items"
    :loading="walletsLoading"
    :peers="peers"
    all
    @revoked="onApiRevoked"
  />
  <ShareForgetModal
    v-model="forgetting"
    :items="items"
    :peers="peers"
    :loading="walletsLoading"
  />
</template>
