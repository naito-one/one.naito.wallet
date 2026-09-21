<script setup lang="ts">
import { eq } from 'drizzle-orm'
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
const { localeProperties } = useI18n()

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

async function forget(peer: schema.KnownUser) {
  await db
    .update(schema.knownUsers)
    .set({ deleted: true })
    .where(eq(schema.knownUsers.id, peer.id))
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <section>
      <h2 class="text-center text-2xl">Your greeting link</h2>
      <h3 class="text-muted mt-2 text-center text-lg">
        Generate a shareable link so others can verify your identity and share
        wallets with you
      </h3>
      <form class="mt-6 flex items-end gap-2" @submit.prevent="createLink">
        <UFormField label="Nickname" name="nickname" class="grow">
          <UInput v-model="nickname" :placeholder="defaultNickname" />
        </UFormField>
        <UButton
          :loading="busyCreatingLink"
          type="submit"
          leading-icon="material-symbols:ar-stickers-outline"
          >Get link</UButton
        >
      </form>
    </section>

    <section class="mt-12">
      <h2 class="text-center text-2xl">Known users</h2>
      <h3 class="text-muted mt-2 mb-6 text-center text-lg">
        Users who’s identities you previously verified
      </h3>
      <!-- TODO: show loading instead until the list is loaded -->
      <p v-if="peers.length === 0" class="text-muted italic">
        Nobody yet. Open someone's greeting link to add them, or scan their QR
        code below.
      </p>
      <ul v-else class="mt-8 flex w-full flex-col gap-2">
        <li
          v-for="r of rows"
          :key="r.peer.id"
          :class="`${r.reverified === false ? 'bg-stale' : 'bg-elevated'} relative overflow-hidden rounded-md`"
        >
          <div
            v-if="r.reverified === false"
            class="stripes absolute top-0 left-0 h-full w-full"
          ></div>
          <div class="relative z-10 flex items-center gap-1">
            <span class="grow truncate rounded-l-md p-4">{{
              r.peer.nickname
            }}</span>

            <UBadge
              size="lg"
              color="secondary"
              variant="solid"
              :label="`v${r.peer.version}`"
            />
            <UBadge
              size="lg"
              color="secondary"
              variant="solid"
              :label="
                r.peer.verifiedAt.toLocaleDateString(localeProperties.language)
              "
            />

            <UButton
              color="neutral"
              variant="ghost"
              class="w-13 justify-center rounded-none rounded-r-md"
              title="Forget"
              @click="forget(r.peer)"
            >
              <UIcon name="material-symbols:delete-outline-rounded" />
            </UButton>
          </div>

          <div v-if="r.reverified === false" class="relative z-10 p-4 pt-0">
            <UIcon
              name="material-symbols:warning-outline-rounded"
              class="mr-2"
            />
            <span
              >This user’s identity changed since you last verified them</span
            >
          </div>
        </li>
      </ul>

      <UButton
        leading-icon="material-symbols:qr-code-rounded"
        block
        class="mt-6"
      >
        Add user from QR code
      </UButton>
    </section>
  </div>
  <ShareGreetingModal :link="link" v-model="openGreetingModal" />
</template>
