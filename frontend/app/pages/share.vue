<script setup lang="ts">
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  greetingLink,
  latestPeers,
  lockedSession,
  reverify,
  session,
} from '~/lib/session'
import { runAfterRedraw } from '~/utils'

const localePath = useLocalePath()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'))
}

const openGreetingModal = ref(false)
const busyCreatingLink = ref(false)

const knownUsers = liveIncrementalQuery(
  db.select().from(schema.knownUsers),
  schema.knownUsers.id,
)
// the version is shown so an entry the server serves again for an old key reads as older (docs/security-whitepaper.md, Section 7.4)
const peers = computed(() =>
  [...latestPeers(knownUsers.rows.value ?? []).values()].sort((a, b) =>
    a.nickname.localeCompare(b.nickname),
  ),
)

const reverified = ref(new Map<string, boolean>())

// token guards against stale async writes when peers change mid-flight
let reverifyToken = 0

watch(
  peers,
  async (list) => {
    const token = ++reverifyToken
    reverified.value.clear()

    await Promise.all(
      list.map(async (peer) => {
        let ok = false
        try {
          await reverify(peer)
          ok = true
        } catch {
          ok = false
        }
        if (token === reverifyToken) reverified.value.set(peer.id, ok)
      }),
    )
  },
  { immediate: true },
)

const loading = useFirstSync(['known_users'], knownUsers)

const rows = computed(() =>
  peers.value.map((peer) => ({
    peer,
    reverified: reverified.value.get(peer.id),
  })),
)
const defaultNickname = computed(
  () => (session.value ?? lockedSession.value)?.username ?? '',
)
const nickname = ref('')
const link = ref('')
const forgetting = ref<schema.KnownUser | null>(null)

async function createLink() {
  if (busyCreatingLink.value) {
    return
  }
  busyCreatingLink.value = true
  await runAfterRedraw()
  const url = new URL(localePath('/greeting'), window.location.origin)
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
      <form class="mt-6 flex items-end gap-2" @submit.prevent="createLink">
        <UFormField
          :label="$t('pages.share.greetingLink.nickname')"
          name="nickname"
          class="grow"
        >
          <UInput v-model="nickname" :placeholder="defaultNickname" />
        </UFormField>
        <UTooltip arrow :text="$t('pages.share.greetingLink.createTooltip')">
          <UButton
            :loading="busyCreatingLink"
            type="submit"
            leading-icon="material-symbols:ar-stickers-outline"
            >{{ $t('pages.share.greetingLink.create') }}</UButton
          >
        </UTooltip>
      </form>
    </section>

    <section class="mt-12 w-full">
      <h2 class="text-center text-2xl">
        {{ $t('pages.share.knownUsers.title') }}
      </h2>
      <h3 class="text-muted mt-2 mb-6 text-center text-lg">
        {{ $t('pages.share.knownUsers.description') }}
      </h3>
      <p v-if="!loading && peers.length === 0" class="text-muted italic">
        {{ $t('pages.share.knownUsers.empty') }}
      </p>
      <ul v-else class="mt-8 flex w-full flex-col gap-2">
        <li v-if="!loading" v-for="r of rows" :key="r.peer.id">
          <ShareKnownUser
            :r="r"
            :can-forget="true"
            @forget="forgetting = r.peer"
          />
        </li>
        <li
          v-else
          class="bg-elevated flex animate-pulse items-center rounded-md"
        >
          <div class="my-2 mr-auto ml-4 flex h-10 items-center justify-center">
            <div class="bg-muted h-4 w-24 rounded-full"></div>
          </div>

          <div class="my-2 mr-1 flex h-10 items-center justify-center">
            <div class="bg-muted size-7 rounded-md"></div>
          </div>
          <div class="my-2 mr-1 flex h-10 items-center justify-center">
            <div class="bg-muted h-7 w-22 rounded-md"></div>
          </div>
          <div class="mx-4 my-2 flex h-10 w-5 items-center justify-center">
            <div class="bg-muted size-4 rounded-xs"></div>
          </div>
        </li>
      </ul>

      <UTooltip arrow :text="$t('pages.share.knownUsers.scanTooltip')">
        <UButton
          leading-icon="material-symbols:qr-code-rounded"
          block
          class="mt-6"
        >
          {{ $t('pages.share.knownUsers.scan') }}
        </UButton>
      </UTooltip>
    </section>
  </div>
  <ShareGreetingModal :link="link" v-model="openGreetingModal" />
  <ShareForgetModal v-model="forgetting" />
</template>
