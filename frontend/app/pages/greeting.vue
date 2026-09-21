<script setup lang="ts">
import { and, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { decodeGreeting, introduces } from '~/lib/crypto/greeting'
import { acceptGreeting, latestPeers, session } from '~/lib/session'

const route = useRoute()
const localePath = useLocalePath()
const toast = useToast()
const { $sync } = useNuxtApp()
const { localeProperties } = useI18n()

const greeting = computed(() => {
  try {
    return decodeGreeting(route.hash)
  } catch {
    return null
  }
})
const nickname = ref(greeting.value?.nickname ?? '')

// deleted entries too, since a new entry takes the version after all of them
const knownUsers = liveIncrementalQuery(
  db.select().from(schema.knownUsers),
  schema.knownUsers.id,
)
// our current entry for whoever the link introduces
const current = computed(() => {
  const introduced = greeting.value
  return introduced
    ? latestPeers(knownUsers.rows.value ?? []).get(introduced.userId)
    : undefined
})
// if we already verified this user with the key the link introduces, there is nothing left to verify
const alreadyKnown = computed(
  () =>
    current.value &&
    greeting.value &&
    introduces(greeting.value, current.value.signingPublicKey),
)

/**
 * Record the peer. An entry for an earlier key of theirs is replaced by one with the next version (docs/security-whitepaper.md, Section 7.3)
 */
async function verify() {
  try {
    // the new entry takes the version after every stored one, so an entry the server hasn't delivered yet must not be missing
    await $sync.settle(['known_users'])
    const peer = await acceptGreeting(
      route.hash,
      nickname.value,
      await db.select().from(schema.knownUsers),
    )
    await db.transaction(async (tx) => {
      await tx
        .update(schema.knownUsers)
        .set({ deleted: true })
        .where(
          and(
            eq(schema.knownUsers.userId, peer.userId),
            not(schema.knownUsers.deleted),
          ),
        )
      await tx.insert(schema.knownUsers).values(peer)
    })
    await navigateTo(localePath('/share'))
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
        <strong>{{ current!.nickname }}</strong
        >, with the same keys (version {{ current!.version }}).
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
      <p v-if="current">
        You verified this user before as
        <strong>{{ current.nickname }}</strong
        >, version {{ current.version }}, on
        {{
          new Date(current.verifiedAt).toLocaleDateString(
            localeProperties.language,
          )
        }}. This link carries different keys: they changed their password, or
        the server is substituting keys. Only replace the entry if they sent you
        this link themselves. The new entry will be version
        {{ current.version + 1 }}.
      </p>
      <UFormField label="Your name for them">
        <UInput v-model="nickname" />
      </UFormField>
      <UButton type="submit" :disabled="!nickname" class="self-start">
        {{ current ? 'Replace' : 'Verify' }}
      </UButton>
    </form>
  </div>
</template>
