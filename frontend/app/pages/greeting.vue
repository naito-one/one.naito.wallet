<script setup lang="ts">
import { and, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { decodeGreeting, introduces } from '~/lib/crypto/greeting'
import { acceptGreeting, latestPeers, reverify } from '~/lib/session'
import { runAfterRedraw } from '~/utils'

const route = useRoute()
const localePath = useLocalePath()
const toast = useToast()
const failed = useErrorToast()
const { $sync } = useNuxtApp()
const { t, localeProperties } = useI18n()

const greeting = computed(() => {
  try {
    return decodeGreeting(route.hash)
  } catch {
    return null
  }
})
const nickname = ref('')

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

const reverified = ref<boolean | undefined>(undefined)

// token guards against stale async writes when peers change mid-flight
let reverifyToken = 0

watch(
  current,
  async (peer) => {
    const token = ++reverifyToken
    if (!peer) {
      return
    }

    let ok = false
    try {
      await reverify(peer)
      ok = true
    } catch {
      ok = false
    }
    if (token === reverifyToken) reverified.value = ok
  },

  { immediate: true },
)

const busy = ref(false)

/**
 * Record the peer. An entry for an earlier key of theirs is replaced by one with the next version (docs/security-whitepaper.md, Section 7.3)
 */
async function verify() {
  if (busy.value || !greeting.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    // the new entry takes the version after every stored one, so an entry the server hasn't delivered yet must not be missing
    await $sync.settle(['known_users'])
    const peer = await acceptGreeting(
      route.hash,
      nickname.value || greeting.value.nickname,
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
    toast.add({
      title: t('pages.greeting.verified'),
      description: t('pages.greeting.verifiedDescription', {
        nickname: peer.nickname,
        version: peer.version,
        verifiedAt: peer.verifiedAt.toLocaleDateString(
          localeProperties.value.language,
        ),
      }),
      color: 'success',
    })
    await navigateTo(localePath('/share'))
  } catch (e) {
    failed(t('pages.greeting.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <section class="w-full">
      <h2 class="text-center text-2xl">{{ $t('pages.greeting.greeting') }}</h2>
      <h3 class="text-muted mt-2 mb-6 text-center text-lg">
        <template v-if="alreadyKnown">
          {{ $t('pages.greeting.alreadyKnown') }}
        </template>
        <template v-else-if="greeting">
          {{
            $t(
              current
                ? 'pages.greeting.introducingKnown'
                : 'pages.greeting.introducing',
              { nickname: greeting.nickname },
            )
          }}
        </template>
        <template v-else>
          {{ $t('pages.greeting.damaged') }}
        </template>
      </h3>

      <p v-if="current" class="mb-2">{{ $t('pages.greeting.previous') }}</p>
      <ShareKnownUser
        v-if="current"
        :r="{ peer: current, reverified }"
        :can-forget="false"
        class="mb-6"
      />

      <form
        v-if="greeting && !alreadyKnown"
        class="mb-2"
        @submit.prevent="verify"
      >
        <UFormField
          :label="
            $t(
              current
                ? 'pages.greeting.newNickname'
                : 'pages.greeting.nickname',
            )
          "
          name="nickname"
        >
          <UInput v-model="nickname" :placeholder="greeting.nickname" />
        </UFormField>
        <UTooltip
          arrow
          :text="
            $t(
              current
                ? 'pages.greeting.updateTooltip'
                : 'pages.greeting.addTooltip',
            )
          "
        >
          <UButton
            class="mt-6"
            :loading="busy"
            type="submit"
            block
            leading-icon="material-symbols:how-to-reg-outline-rounded"
            >{{
              $t(current ? 'pages.greeting.update' : 'pages.greeting.add')
            }}</UButton
          >
        </UTooltip>
      </form>
      <UButton
        to="/share"
        block
        leading-icon="material-symbols:arrow-back-rounded"
        :color="greeting && !alreadyKnown ? 'neutral' : 'primary'"
        variant="soft"
        >{{ $t('pages.greeting.back') }}</UButton
      >
    </section>
    <AlertSecureChannel v-if="!alreadyKnown" class="mt-auto" />
  </div>
</template>
