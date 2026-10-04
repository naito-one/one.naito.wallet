<script setup lang="ts">
import { and, eq, not } from 'drizzle-orm'
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { db } from '~/db/database'
import { APIError } from '~/lib/client'
import {
  changePassword,
  checkPassword,
  latestPeers,
  lockedSession,
  nextAccountKeys,
  session,
  untrustedSession,
} from '~/lib/session'
import { REKEYED_TABLES } from '~/sync/registry'
import { createLocalStore } from '~/sync/store'
import { coercedString, runAfterRedraw } from '~/utils'
import {
  walletGrants,
  wallets,
  type KnownUser,
  type WalletGrant,
} from '~/db/schema'

const localePath = useLocalePath()
const toast = useToast()
const { t } = useI18n()
const failed = useErrorToast()
const accessLevelLabel = useAccessLevelLabel()
const { $sync, $rotation } = useNuxtApp()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'), {
    replace: true,
  })
}

const schema = computed(() =>
  z
    .object({
      // TODO: proper requirements
      password: coercedString.pipe(
        z.string().min(1, { error: t('validation.nonempty') }),
      ),
      // TODO: proper requirements
      newPassword: coercedString.pipe(
        z.string().min(1, { error: t('validation.nonempty') }),
      ),
      confirmNewPassword: coercedString.pipe(
        z.string().min(1, { error: t('validation.nonempty') }),
      ),
      readManual: z.literal<boolean>(true, {
        error: t('validation.mustCheck'),
      }),
      understandRotation: z.literal<boolean>(true, {
        error: t('validation.mustCheck'),
      }),
    })
    .refine((data) => data.newPassword === data.confirmNewPassword, {
      path: ['confirmNewPassword'],
      error: t('validation.mustMatch', {
        field: t('pages.settings.changePassword.form.newPassword'),
      }),
    }),
)

type Schema = z.output<typeof schema.value>

const state = reactive<Schema>({
  password: '',
  newPassword: '',
  confirmNewPassword: '',
  readManual: false,
  understandRotation: false,
})

function resetState() {
  Object.assign(state, {
    password: '',
    newPassword: '',
    confirmNewPassword: '',
    readManual: false,
    understandRotation: false,
  })
}

const busy = ref(false)
const progress = ref('')

// the rotations the password change is followed by are lost with the tab on an untrusted device, so the form is blocked there
const untrusted = computed(() => untrustedSession())

// a rotation running on this device, such as one resumed in the background after a restart, has to complete before the password can change, since the change would wrap its key for the new account keys before its rows are re-encrypted
const rotatingHere = computed(() => $rotation.status.rotating.length > 0)

/**
 * A wallet the user owns, with the grants they issued on it, which the rotation the password change is followed by either reissues or drops
 */
interface Owned {
  walletId: string
  name: string
  issued: { grant: WalletGrant; peer: KnownUser }[]
}

/**
 * The lists the user is asked to confirm, or null before they asked to change the password (docs/security-whitepaper.md, Section 5.4, step 1)
 */
const confirming = ref<Owned[] | null>(null)

const open = useTargetModal(confirming)

// the passwords are typed again for the next attempt, whether the confirmation was closed, cancelled or gone through
watch(confirming, (value) => {
  if (!value) {
    resetState()
  }
})

/**
 * The wallets of the confirmation whose access the user has to check, which are the ones they share. A wallet shared with nobody is rotated too, but there is nothing to confirm on it
 */
const shared = computed(
  () => confirming.value?.filter(({ issued }) => issued.length > 0) ?? [],
)

/**
 * Every peer the confirmation lists, once each, since one peer can hold a grant on several wallets
 */
const confirmingPeers = computed(() => [
  ...new Map(
    shared.value.flatMap(({ issued }) =>
      issued.map(({ peer }) => [peer.id, peer] as const),
    ),
  ).values(),
])

const checks = usePeerChecks(confirmingPeers)

/**
 * Whether each issued grant keeps access through the rotation, by grant id
 */
const keep = reactive<Record<string, boolean>>({})

/**
 * @throws If the change can't start: the session isn't trusted, so the rotations it is followed by would be lost with the tab, or a rotation is running, whose key the change would wrap for the new keys before its rows are re-encrypted
 */
function checkCanChange() {
  if (!session.value?.trusted) {
    throw new Error(t('pages.settings.changePassword.blockedUntrusted'))
  }
  if ($rotation.status.rotating.length > 0) {
    throw new Error(t('pages.settings.changePassword.blockedRotating'))
  }
}

/**
 * Check the passwords, then show who keeps access to each wallet the user owns
 */
async function onSubmit(event: FormSubmitEvent<Schema>) {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    // rotating is long, so a wrong password is caught before it starts
    checkPassword(state.password)
    checkCanChange()
    const { userId } = session.value!
    // the server refuses a change that leaves out a known-users entry, deleted ones included, and a first sync leaves those out
    await $sync.resyncKnownUsers()
    await $sync.settle(REKEYED_TABLES, [], { everyRowOpened: true })
    const { grants, knownUsers } =
      await createLocalStore(db).grantsAndKnownUsers()
    const peers = latestPeers(knownUsers)
    // every wallet the user owns is rotated, one whose row isn't stored here included
    const owned = await db
      .select({
        walletId: walletGrants.walletId,
        name: wallets.name,
      })
      .from(walletGrants)
      .leftJoin(wallets, eq(wallets.id, walletGrants.walletId))
      .where(
        and(
          eq(walletGrants.userId, userId),
          eq(walletGrants.grantedBy, userId),
          not(walletGrants.deleted),
        ),
      )
    confirming.value = owned.map(({ walletId, name }) => ({
      walletId,
      name: name ?? walletId,
      // a grant held by someone the user forgot is left out, so the rotation drops it. we have no keys left to verify them with, so it could only be reissued to whoever the server says they are
      issued: grants
        .filter(
          (g) =>
            g.walletId === walletId &&
            g.grantedBy === userId &&
            g.userId !== userId &&
            !g.deleted,
        )
        .flatMap((grant) => {
          const peer = peers.get(grant.userId)
          return peer ? [{ grant, peer }] : []
        }),
    }))
    for (const key of Object.keys(keep)) {
      delete keep[key]
    }
    for (const { issued } of confirming.value) {
      for (const { grant } of issued) {
        keep[grant.id] = true
      }
    }
  } catch (e) {
    failed(t('pages.settings.changePassword.failed'), e)
  } finally {
    busy.value = false
  }
}

/**
 * Replace the account's keys, then rotate every wallet the user owns under the new ones, for the users they confirmed (docs/security-whitepaper.md, Section 5.4)
 */
async function onConfirm() {
  const owned = confirming.value
  if (!owned || busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  const kept = owned.map(({ walletId, name, issued }) => ({
    walletId,
    name,
    grants: issued
      .filter(({ grant }) => keep[grant.id])
      .map(({ grant: { id, userId, accessLevel } }) => ({
        id,
        userId,
        accessLevel,
      })),
  }))
  try {
    checkCanChange()
    const next = nextAccountKeys(state.newPassword)
    // stored before the keys are replaced, so a device that stops right after still rotates every wallet once unlocked with the new password
    for (const { walletId, grants } of kept) {
      await $rotation.prepare(walletId, grants, next.sign.publicKey)
    }
    progress.value = `${t('pages.settings.changePassword.progress', {
      current: 1,
      total: kept.length + 1,
    })} ${t('pages.settings.changePassword.replacing')}`
    const { grants, knownUsers } =
      await createLocalStore(db).grantsAndKnownUsers()
    let rekeyed
    try {
      rekeyed = await changePassword(state.password, next, grants, knownUsers)
    } catch (e) {
      // the server refused, so the rotations will never run. without an answer the change may have gone through, and they run once unlocked with the new password
      if (e instanceof APIError) {
        for (const { walletId } of kept) {
          await $rotation.discard(walletId)
        }
      }
      throw e
    }
    await $sync.applyRemote('wallet_grants_issued', rekeyed.grants)
    await $sync.applyRemote('known_users', rekeyed.knownUsers)
  } catch (e) {
    failed(t('pages.settings.changePassword.failed'), e)
    busy.value = false
    progress.value = ''
    return
  }
  // the modal stays open through the rotations, so the user sees how far they got and doesn't start something else meanwhile
  try {
    for (const [i, { walletId, name, grants }] of kept.entries()) {
      progress.value = `${t('pages.settings.changePassword.progress', {
        current: i + 2,
        total: kept.length + 1,
      })} ${t('pages.settings.changePassword.rotating', { name })}`
      await $rotation.rotate(walletId, grants)
    }
    toast.add({
      title: t('pages.settings.changePassword.succeeded'),
      color: 'success',
    })
  } catch (e) {
    // the password already changed. every rotation is stored, and resuming tries them again in the background
    failed(t('pages.settings.changePassword.rotationFailed'), e)
    void $rotation.resume()
  } finally {
    confirming.value = null
    busy.value = false
    progress.value = ''
  }
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <section class="mb-6 w-full">
      <h2 class="text-center text-2xl">
        {{ $t('pages.settings.changePassword.title') }}
      </h2>
      <h3 class="text-muted mt-2 text-center text-lg">
        {{ $t('pages.settings.changePassword.description') }}
      </h3>
      <UForm
        :schema="schema"
        :state="state"
        @submit="onSubmit"
        class="mt-6 w-full"
      >
        <UFormField
          required
          :label="$t('pages.settings.changePassword.form.password')"
          name="password"
        >
          <UInput v-model="state.password" type="password" />
        </UFormField>

        <UFormField
          required
          :label="$t('pages.settings.changePassword.form.newPassword')"
          name="newPassword"
          class="mt-2"
        >
          <UInput v-model="state.newPassword" type="password" />
        </UFormField>

        <UFormField
          required
          :label="$t('pages.settings.changePassword.form.confirmNewPassword')"
          name="confirmNewPassword"
          class="mt-2"
        >
          <UInput v-model="state.confirmNewPassword" type="password" />
        </UFormField>

        <!-- hide the checkboxes if we can't change password anyways, for a cleaner UI -->
        <UFormField name="readManual" v-if="!untrusted">
          <UCheckbox required v-model="state.readManual" size="xl" class="mt-2">
            <template #label>
              <i18n-t keypath="pages.signup.form.readManual.base" tag="span">
                <template v-slot:manual>
                  <UTooltip
                    arrow
                    :text="$t('pages.signup.form.readManual.manualTooltip')"
                  >
                    <ULink
                      class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
                      ><UIcon name="material-symbols:open-in-new-rounded" />
                      {{ $t('pages.signup.form.readManual.manual') }}</ULink
                    >
                  </UTooltip>
                </template>
              </i18n-t>
            </template>
          </UCheckbox>
        </UFormField>

        <UFormField name="understandRotation" v-if="!untrusted">
          <UCheckbox
            required
            v-model="state.understandRotation"
            size="xl"
            class="mt-2"
            :label="$t('pages.settings.changePassword.form.understandRotation')"
          />
        </UFormField>

        <UButton
          :loading="busy || rotatingHere"
          :disabled="untrusted"
          block
          type="submit"
          class="mt-6"
          >{{ $t('pages.settings.changePassword.title') }}</UButton
        >
      </UForm>
    </section>

    <AlertUntrustedDevice v-if="untrusted" class="mt-auto" />
  </div>
  <UModal
    v-model:open="open"
    :dismissible="!busy"
    :close="!busy"
    :title="$t('pages.settings.changePassword.confirm.title')"
  >
    <template #body>
      <div v-if="confirming" class="flex flex-col gap-3">
        <!-- everyone who keeps access is listed, since this is where the server could replay an old known user, whose keys it knows, as the latest version of a peer who keeps access -->
        <i18n-t keypath="pages.settings.changePassword.confirm.verify" tag="p">
          <template v-slot:more>
            <UTooltip
              arrow
              :text="$t('pages.settings.changePassword.confirm.moreTooltip')"
            >
              <ULink
                class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
                ><UIcon name="material-symbols:open-in-new-rounded" />
                {{ $t('pages.settings.changePassword.confirm.more') }}</ULink
              >
            </UTooltip>
          </template>
        </i18n-t>
        <div v-for="wallet of shared" :key="wallet.walletId">
          <h3 class="mb-2 font-semibold">
            {{
              $t('pages.settings.changePassword.confirm.wallet', {
                name: wallet.name,
              })
            }}
          </h3>
          <ul class="flex flex-col gap-2">
            <li
              v-for="{ grant, peer } of wallet.issued"
              :key="grant.id"
              class="flex items-center gap-2"
            >
              <ShareKnownUser
                :peer="peer"
                :check="checks.get(peer.id)"
                :can-forget="false"
                class="grow"
              />
              <span>{{ accessLevelLabel(grant) }}</span>
              <UCheckbox v-model="keep[grant.id]" size="xl" :disabled="busy" />
            </li>
          </ul>
        </div>

        <div v-if="!progress" class="mt-3 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="soft"
            :disabled="busy"
            @click="confirming = null"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton block :loading="busy" @click="onConfirm">
            {{ $t('general.confirm') }}
          </UButton>
        </div>
        <div
          v-else
          class="stripes stripes-scroll bg-good mt-3 flex h-9 w-full items-center justify-center rounded-md"
        >
          <span class="z-10 text-center"> {{ progress }} </span>
        </div>
      </div>
    </template>
  </UModal>
</template>
