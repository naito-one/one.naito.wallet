<script setup lang="ts">
import { and, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { decodeGreeting, introduces } from '~/lib/crypto/greeting'
import { acceptGreeting, session } from '~/lib/session'

const route = useRoute()
const localePath = useLocalePath()
const toast = useToast()

const greeting = computed(() => {
  try {
    return decodeGreeting(route.hash)
  } catch {
    return null
  }
})
const nickname = ref(greeting.value?.nickname ?? '')

const peers = liveIncrementalQuery(
  db.select().from(schema.knownUser).where(not(schema.knownUser.deleted)),
  schema.knownUser.id,
)
// if we already verified this user with the key the link introduces, there is nothing left to verify
const alreadyKnown = computed(() => {
  const introduced = greeting.value
  if (!introduced) {
    return undefined
  }
  return peers.rows.value?.find(
    (peer) =>
      peer.userId === introduced.userId &&
      introduces(introduced, peer.signingPublicKey),
  )
})

/**
 * Record the peer, replacing an earlier entry for them, such as once their keys changed
 */
async function verify() {
  try {
    const peer = await acceptGreeting(route.hash, nickname.value)
    const [existing] = await db
      .select({ id: schema.knownUser.id })
      .from(schema.knownUser)
      .where(
        and(
          eq(schema.knownUser.userId, peer.userId),
          not(schema.knownUser.deleted),
        ),
      )
    if (existing) {
      await db
        .update(schema.knownUser)
        .set(peer)
        .where(eq(schema.knownUser.id, existing.id))
    } else {
      await db.insert(schema.knownUser).values(peer)
    }
    await navigateTo(localePath('/known-users'))
  } catch (e) {
    console.error(e)
    toast.add({
      title: 'Verification failed',
      description: String(e),
      color: 'error',
      icon: 'i-material-symbols-error-outline',
    })
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-xl flex-col gap-4 p-4">
    <h1 class="text-2xl">Greeting</h1>
    <p v-if="!session">Log in, then open this link again.</p>
    <p v-else-if="!greeting">This greeting link is incomplete or damaged.</p>
    <template v-else-if="alreadyKnown">
      <p>
        You already verified this user as
        <strong>{{ alreadyKnown.nickname }}</strong
        >, with the same keys.
      </p>
      <UButton :to="localePath('/known-users')" class="self-start">
        Back to known users
      </UButton>
    </template>
    <form v-else class="flex flex-col gap-2" @submit.prevent="verify">
      <p>
        Someone introduces themselves as
        <strong>{{ greeting.nickname }}</strong
        >. Only verify them if this link reached you over a channel you trust.
      </p>
      <UFormField label="Your name for them">
        <UInput v-model="nickname" />
      </UFormField>
      <UButton type="submit" :disabled="!nickname">Verify</UButton>
    </form>
  </div>
</template>
