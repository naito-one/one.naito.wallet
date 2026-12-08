<script setup lang="ts">
import { and, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  decodeGreeting,
  GREETING_NICKNAME_MAX_LENGTH,
  introduces,
} from '~/lib/crypto/greeting'
import { acceptGreeting, lockedSession, session } from '~/lib/session'
import { latestPeers } from '~/lib/keyring'
import { runAfterRedraw } from '~/utils'

const route = useRoute()
const localePath = useLocalePath()
const toast = useToast()
const failed = useErrorToast()
const { $sync } = useNuxtApp()
const { t, localeProperties } = useI18n()

// a locked session is unlocked by UnlockModal. after login, we come back to this page with the same link
if (!session.value && !lockedSession.value) {
  await navigateTo(
    { path: localePath('/login'), query: { redirect: route.fullPath } },
    { replace: true },
  )
}

const greeting = computed(() => {
  try {
    return decodeGreeting(route.hash)
  } catch {
    return null
  }
})
const nickname = ref('')

// deleted entries too, because a new entry takes the version after all of them
const knownUsers = liveIncrementalQuery(
  db.select().from(schema.knownUsers),
  schema.knownUsers.id,
)
// our current entry for the user in the link
const current = computed(() => {
  const introduced = greeting.value
  return introduced
    ? latestPeers(knownUsers.rows.value ?? []).get(introduced.userId)
    : undefined
})
// we already verified this user with the key in the link
const alreadyKnown = computed(
  () =>
    current.value &&
    greeting.value &&
    introduces(
      greeting.value,
      current.value.signingPublicKey,
      current.value.accountSuite,
    ),
)

const checks = usePeerChecks(
  computed(() => (current.value ? [current.value] : [])),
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
    // the new entry takes the version after every stored one, so we need them all, including those not delivered or opened yet
    await $sync.settle(['known_users'], [], { everyRowOpened: true })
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
      icon: 'material-symbols:check-circle-outline-rounded',
    })
    // the share page offers to give the wallets shared with their old keys a new key
    await navigateTo(
      localePath({ path: '/share', query: { verified: peer.userId } }),
    )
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
    <section class="mb-6 w-full">
      <h2 class="text-center text-2xl">{{ $t('pages.greeting.greeting') }}</h2>
      <!-- whether the user is already known decides everything below -->
      <USkeleton v-if="!knownUsers.rows.value" class="mt-2 h-48 w-full" />
      <template v-else>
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
          :peer="current"
          :check="checks.get(current.id)"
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
            <UInput
              v-model="nickname"
              :maxlength="GREETING_NICKNAME_MAX_LENGTH"
              :placeholder="greeting.nickname"
            />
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
          :ui="{ leadingIcon: 'rtl:-scale-x-100' }"
          :color="greeting && !alreadyKnown ? 'neutral' : 'primary'"
          variant="soft"
          >{{ $t('general.back') }}</UButton
        >
      </template>
    </section>
    <AlertSecureChannel
      v-if="knownUsers.rows.value && !alreadyKnown"
      class="mt-auto"
    />
  </div>
</template>
