<script setup lang="ts">
import { DateTime } from 'luxon'
import type { ApiKey } from '~/lib/apiKeys'
import { preferences } from '~/lib/preferences'
import { loggedOut } from '~/lib/session'
import { unpaid } from '~/lib/subscription'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { $sync } = useNuxtApp()

const { items, peers, queries } = useWalletItems(t('pages.index.sharedWallet'))
// revoking rotates wallets, so they must be fully synced
const walletsLoading = useFirstSync(
  ['wallets', 'wallet_grants_issued', 'wallet_grants_held'],
  queries.wallets,
  queries.grants,
)

/**
 * Whether the grants are still downloading. Until they are done, we may hold a domain key that a rotation on another device retired, and the server would refuse the new key (docs/security-whitepaper.md, Section 8.3)
 */
const grantsLoading = computed(() => $sync.catchingUp(['wallet_grants_held']))

const { keys, failed, load } = useApiKeys()

const creating = ref(false)
/**
 * The keys being revoked
 */
const revoking = ref<ApiKey[] | null>(null)
/**
 * The key just created, shown once
 */
const shown = ref<string | null>(null)

async function onCreated(apiKey: string) {
  shown.value = apiKey
  await load()
}

function walletName(walletId: string): string {
  return (
    items.value?.find((item) => item.wallet.id === walletId)?.wallet.name ??
    t('pages.index.sharedWallet')
  )
}

/**
 * Returns true if the key can no longer reach one of its wallets
 */
function lost(key: ApiKey): boolean {
  return key.wallets.some((wallet) => wallet.lost)
}

function lastUsed(key: ApiKey): string {
  return key.lastUsedAt
    ? t('pages.share-api.lastUsed', {
        date: DateTime.fromJSDate(key.lastUsedAt)
          .setLocale(locale.value)
          .toLocaleString(DateTime.DATETIME_MED),
      })
    : t('pages.share-api.neverUsed')
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <section class="w-full">
      <h2 class="text-center text-2xl">
        {{ $t('pages.share-api.share-api') }}
      </h2>
      <h3 class="text-muted mt-2 text-center text-lg">
        {{ $t('pages.share-api.description') }}
      </h3>

      <ul class="mt-8 flex w-full flex-col gap-2">
        <li
          v-if="keys === null && (!$sync.status.online || failed)"
          class="text-muted flex h-22 items-center justify-center italic"
        >
          <p class="text-center">
            {{
              $sync.status.online
                ? $t('general.apiKeysLoadFailed')
                : $t('general.unavailableOffline')
            }}
          </p>
        </li>

        <li
          v-else-if="keys === null"
          class="bg-elevated flex animate-pulse items-center rounded-md"
        >
          <div class="ms-4 me-auto flex flex-col py-2">
            <div class="bg-muted my-1 h-4 w-40 rounded-full"></div>
            <div class="bg-muted my-0.75 h-3.5 w-28 rounded-full"></div>
            <!-- inline on a text line like the badge, whose baseline is its icon's bottom edge -->
            <p class="mt-1">
              <span class="bg-muted inline-flex w-24 rounded-md py-1">
                <span class="size-5"></span>
              </span>
            </p>
          </div>
          <div class="flex w-13 justify-center">
            <div class="bg-muted size-4 rounded-xs"></div>
          </div>
        </li>

        <li
          v-else-if="keys.length === 0"
          class="text-muted flex h-22 items-center justify-center italic"
        >
          <p class="text-center">{{ $t('pages.share-api.empty') }}</p>
        </li>

        <li
          v-for="key of keys ?? []"
          :key="key.id"
          :class="`${lost(key) ? 'bg-stale' : 'bg-elevated'} relative overflow-hidden rounded-md`"
        >
          <div
            v-if="lost(key)"
            class="stripes absolute top-0 left-0 h-full w-full"
          ></div>
          <div class="relative z-10 flex items-center">
            <div class="ms-4 me-auto flex min-w-0 flex-col py-2">
              <p class="truncate font-semibold">
                <template v-if="key.record">
                  {{ key.record.name }} (<span
                    class="text-muted font-mono font-normal"
                    >••••{{ key.record.hint }}</span
                  >)
                </template>
                <template v-else>{{
                  $t('pages.share-api.unreadable')
                }}</template>
              </p>
              <p v-if="lost(key)">
                <UIcon
                  name="material-symbols:warning-outline-rounded"
                  class="me-2 align-[-0.125em]"
                />
                <span>{{ $t('pages.share-api.lost') }}</span>
              </p>
              <p v-else class="text-muted text-sm">{{ lastUsed(key) }}</p>
              <ul class="mt-1 flex flex-wrap gap-1">
                <li v-for="wallet of key.wallets" :key="wallet.walletId">
                  <ApiKeyWalletBadge
                    :wallet="wallet"
                    :name="walletName(wallet.walletId)"
                  />
                </li>
              </ul>
            </div>
            <IconButton
              :label="$t('pages.share-api.revoke')"
              color="neutral"
              variant="ghost"
              class="w-13 justify-center self-stretch rounded-none rounded-e-md"
              icon="material-symbols:delete-outline-rounded"
              :disabled="loggedOut"
              @click="revoking = [key]"
            />
          </div>
        </li>
      </ul>

      <!-- the span takes the taps a disabled button ignores, so they open the tooltip -->
      <TapTooltip
        arrow
        :disabled="$sync.status.online"
        :text="$t('general.unavailableOffline')"
      >
        <span class="mt-6 flex">
          <UButton
            block
            :loading="
              $sync.status.online &&
              ((keys === null && !failed) || grantsLoading)
            "
            :disabled="
              !preferences.apiAccess ||
              loggedOut ||
              unpaid ||
              !$sync.status.online ||
              (keys === null && failed)
            "
            class="disabled:pointer-events-none"
            @click="creating = true"
          >
            {{ $t('pages.share-api.create') }}
          </UButton>
        </span>
      </TapTooltip>
      <UButton
        :to="localePath('/share')"
        block
        class="mt-2"
        leading-icon="material-symbols:arrow-back-rounded"
        :ui="{ leadingIcon: 'rtl:-scale-x-100' }"
        color="neutral"
        variant="soft"
        >{{ $t('general.back') }}</UButton
      >
    </section>
  </div>
  <ApiKeyCreateModal v-model="creating" :items="items" @created="onCreated" />
  <ApiKeyShownModal v-model="shown" />
  <ApiKeyRevokeModal
    v-model="revoking"
    :items="items"
    :loading="walletsLoading"
    :peers="peers"
    @revoked="load"
  />
</template>
