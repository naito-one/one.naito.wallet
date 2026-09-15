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

const localePath = useLocalePath()
const toast = useToast()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'))
}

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

watch(peers, () => {
  reverified.value.clear()
  peers.value.forEach(async (p) => {
    try {
      await reverify(p)
      reverified.value.set(p.id, true)
    } catch {
      reverified.value.set(p.id, false)
    }
  })
})

const nickname = ref((session.value ?? lockedSession.value)?.username ?? '')
const link = ref('')

function createLink() {
  const url = new URL(localePath('/greeting'), window.location.origin)
  url.hash = greetingLink(nickname.value)
  link.value = url.toString()
}

async function copyLink() {
  await navigator.clipboard.writeText(link.value)
  toast.add({ title: 'Greeting link copied', color: 'success' })
}

async function forget(peer: schema.KnownUser) {
  await db
    .update(schema.knownUsers)
    .set({ deleted: true })
    .where(eq(schema.knownUsers.id, peer.id))
}
</script>

<template>
  <div class="mx-auto flex max-w-xl flex-col gap-6 p-4">
    <section class="flex flex-col gap-2">
      <h1 class="text-2xl">Known users</h1>
      <p v-if="peers.length === 0">
        Nobody yet. Open someone's greeting link to add them.
      </p>
      <ul class="flex flex-col gap-2">
        <li
          v-for="peer of peers"
          :key="peer.id"
          class="flex items-center gap-2 rounded-md bg-zinc-100 p-4 dark:bg-zinc-900"
        >
          <span class="grow truncate">{{ peer.nickname }}</span>
          <span class="text-sm text-zinc-500">
            version {{ peer.version }}, verified
            {{ new Date(peer.verifiedAt).toLocaleDateString() }}
          </span>
          <span
            v-if="!reverified.get(peer.id)"
            class="rounded-full bg-red-500 px-2 py-1 text-sm"
            >Keys changed</span
          >

          <UButton color="neutral" variant="ghost" @click="forget(peer)">
            Forget
          </UButton>
        </li>
      </ul>
    </section>

    <section class="flex flex-col gap-2">
      <h2 class="text-xl">Your greeting link</h2>
      <p class="text-sm">
        Send it over a channel you both already trust, in person or through a
        messenger you rely on. To share a wallet, you each need the other's.
      </p>
      <form class="flex gap-2" @submit.prevent="createLink">
        <UInput
          v-model="nickname"
          placeholder="Your name for them"
          class="grow"
        />
        <UButton type="submit" :disabled="!nickname">Create link</UButton>
      </form>
      <div v-if="link" class="flex gap-2">
        <UInput :model-value="link" readonly class="grow" />
        <UButton @click="copyLink">Copy</UButton>
      </div>
    </section>
  </div>
</template>
