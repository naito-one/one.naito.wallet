<script setup lang="ts">
import { and, eq, not } from 'drizzle-orm'
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { db } from '~/db/database'
import { APIError } from '~/lib/client'
import {
  changePassword,
  checkPassword,
  loggedOut,
  nextAccountKeys,
  session,
  untrustedSession,
} from '~/lib/session'
import { latestPeers } from '~/lib/keyring'
import { preferences } from '~/lib/preferences'
import { buildStore } from '~/lib/store'
import { unpaid } from '~/lib/subscription'
import { REKEYED_TABLES } from '~/sync/walletRules'
import { createLocalStore, flaggedWallets } from '~/sync/store'
import { coercedString, runAfterRedraw, solidToast } from '~/utils'
import {
  walletGrants,
  wallets,
  type KnownUser,
  type WalletGrant,
} from '~/db/schema'

const toast = useToast()
const { t } = useI18n()
const failed = useErrorToast()
const { $sync, $rotation } = useNuxtApp()

const passwordSchema = usePasswordSchema()

const schema = computed(() =>
  z
    .object({
      password: passwordSchema.value,
      newPassword: passwordSchema.value,
      confirmNewPassword: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      noRecovery: z.literal<boolean>(true, {
        error: '',
      }),
      understandRotation: z.literal<boolean>(true, {
        error: '',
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
  noRecovery: false,
  understandRotation: false,
})
useRevalidatedForm(state)

function resetState() {
  Object.assign(state, {
    password: '',
    newPassword: '',
    confirmNewPassword: '',
    noRecovery: false,
    understandRotation: false,
  })
}

const busy = ref(false)
const progress = ref('')
const deleting = ref(false)

// on an untrusted device, the rotations after a password change are lost with the tab
const untrusted = computed(() => untrustedSession())

/**
 * Wallets this device is rotating, whose lock no other session holds
 */
function runningHere() {
  return $rotation.status.rotating.filter(
    (id) => !$rotation.status.stuck.includes(id),
  )
}

// a running rotation must finish first. the change would wrap its key for the new account keys before its rows are re-encrypted. until the rotations resumed, we don't know whether one runs
const waitForRotations = computed(
  () => !$rotation.status.resumed || runningHere().length > 0,
)

/**
 * True if the user can't change the password until they act, such as by logging in or paying
 */
const cannotChange = computed(
  () => loggedOut.value || untrusted.value || unpaid.value,
)

/**
 * A wallet the user owns, with the grants they issued on it. The rotation after the password change reissues or drops each grant
 */
interface Owned {
  walletId: string
  name: string
  issued: { grant: WalletGrant; peer: KnownUser }[]
  /**
   * True if another session holds the wallet's rotation lock. We take the rotation over from this device's copy before changing the password (docs/security-whitepaper.md, Section 8.3)
   */
  takeOver: boolean
}

/**
 * The lists the user is asked to confirm, or null before they asked to change the password (docs/security-whitepaper.md, Section 5.4, step 1)
 */
const confirming = ref<Owned[] | null>(null)

const open = useTargetModal(confirming)
useModalHistory(open, () => !busy.value)

// clear the passwords whenever the confirmation closes
watch(confirming, (value) => {
  if (!value) {
    resetState()
  }
})

/**
 * The wallets to confirm that are shared with someone. The others are rotated too, but have nothing to confirm
 */
const shared = computed(
  () => confirming.value?.filter(({ issued }) => issued.length > 0) ?? [],
)

/**
 * The wallets whose rotation is taken over from another session
 */
const takingOver = computed(
  () => confirming.value?.filter(({ takeOver }) => takeOver) ?? [],
)

/**
 * Ids of the wallets another session is rotating that this device doesn't store. We can't take their rotation over, so they stay locked
 */
const leftRotating = ref<string[]>([])

const understoodTakeOver = ref(false)

/**
 * True if the confirmation has nothing to show, so the change starts without it. False before the user asked to change the password
 */
const nothingToConfirm = computed(
  () =>
    confirming.value !== null &&
    shared.value.length === 0 &&
    takingOver.value.length === 0 &&
    leftRotating.value.length === 0,
)

/**
 * Every peer in the confirmation, without duplicates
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
 * @throws Error if the session isn't trusted or a rotation is running
 */
function checkCanChange() {
  if (!session.value?.trusted) {
    throw new Error(t('pages.settings.changePassword.blockedUntrusted'))
  }
  if (runningHere().length > 0) {
    throw new Error(t('pages.settings.changePassword.blockedRotating'))
  }
  if (unpaid.value) {
    throw new Error(t('errors.paymentRequired'))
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
    // the server refuses a change missing any row sealed under the user key, and a first sync skips the deleted ones
    await $sync.resyncUserRows()
    await $sync.settle(REKEYED_TABLES, [], { everyRowOpened: true })
    // their rows carry the rotation flags we take over. a wallet shared by someone unverified never opens, so we don't wait for every row
    await $sync.settle(['wallets'])
    const { grants, knownUsers } = await createLocalStore(db).userRows()
    const peers = latestPeers(knownUsers)
    const flagged = new Set((await flaggedWallets(db)).map((r) => r.walletId))
    // every wallet the user owns is rotated, even those not stored here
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
    // taking a rotation over deletes what this device doesn't store, so the wallet's own row has to be here
    leftRotating.value = owned
      .filter(({ walletId, name }) => flagged.has(walletId) && name === null)
      .map(({ walletId }) => walletId)
    understoodTakeOver.value = false
    const rotatable = owned.filter(
      ({ walletId, name }) => !flagged.has(walletId) || name !== null,
    )
    confirming.value = rotatable.map(({ walletId, name }) => ({
      walletId,
      name: name ?? walletId,
      takeOver: flagged.has(walletId),
      // we drop grants of forgotten users. we can't verify their keys anymore, so we would have to trust the server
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
  if (nothingToConfirm.value) {
    await onConfirm()
  }
}

/**
 * Replace the account's keys, then rotate every wallet the user owns under the new ones, for the users they confirmed (docs/security-whitepaper.md, Section 5.4)
 */
async function onConfirm() {
  const owned = confirming.value
  if (
    !owned ||
    busy.value ||
    (takingOver.value.length > 0 && !understoodTakeOver.value)
  ) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  const kept = owned.map((wallet) => ({
    wallet,
    grants: wallet.issued
      .filter(({ grant }) => keep[grant.id])
      .map(({ grant: { id, userId, accessLevel } }) => ({
        id,
        userId,
        accessLevel,
      })),
  }))
  const takeOvers = kept.filter(({ wallet }) => wallet.takeOver)
  const total = takeOvers.length + 1 + kept.length
  const showStep = (current: number, text: string) => {
    progress.value = `${t('pages.settings.changePassword.progress', { current, total })} ${text}`
  }
  try {
    checkCanChange()
    // the server refuses the password change while another session holds a wallet's flag, since the change rewrites our grant on it
    for (const [i, { wallet, grants }] of takeOvers.entries()) {
      showStep(
        i + 1,
        t('pages.settings.changePassword.takingOver', { name: wallet.name }),
      )
      try {
        await $rotation.takeOver(wallet.walletId, grants)
      } catch (e) {
        // the stored takeover is retried in the background
        void $rotation.resume()
        throw e
      }
      // confirming again after a failure doesn't take this wallet over twice
      wallet.takeOver = false
    }
    const next = nextAccountKeys(state.newPassword)
    // stored before the keys change, so the rotations resume if the device stops right after
    for (const { wallet, grants } of kept) {
      await $rotation.prepare(wallet.walletId, grants, next.sign.publicKey)
    }
    showStep(takeOvers.length + 1, t('pages.settings.changePassword.replacing'))
    const rows = await createLocalStore(db).userRows()
    let rekeyed
    try {
      rekeyed = await changePassword(state.password, next, rows)
    } catch (e) {
      // the server refused, so we cancel the rotations. without an answer the change may have gone through, so we keep them
      if (e instanceof APIError) {
        for (const { wallet } of kept) {
          await $rotation.discard(wallet.walletId)
        }
      }
      throw e
    }
    await $sync.applyRemote('wallet_grants_issued', rekeyed.grants)
    await $sync.applyRemote('known_users', rekeyed.knownUsers)
    await $sync.applyRemote('import_templates', rekeyed.importTemplates)
    await $sync.applyRemote('seen_tips', rekeyed.seenTips)
  } catch (e) {
    failed(t('pages.settings.changePassword.failed'), e)
    busy.value = false
    progress.value = ''
    return
  }
  // the modal stays open during the rotations, to show the progress
  try {
    for (const [i, { wallet, grants }] of kept.entries()) {
      showStep(
        takeOvers.length + 2 + i,
        t('pages.settings.changePassword.rotating', { name: wallet.name }),
      )
      await $rotation.rotate(wallet.walletId, grants)
    }
    // stays until dismissed, because the change can take long enough for the user to look away
    toast.add({
      id: 'password-changed',
      title: t('pages.settings.changePassword.succeeded'),
      color: 'success',
      icon: 'material-symbols:check-circle-outline-rounded',
      duration: 0,
      ui: solidToast,
    })
  } catch (e) {
    // the password already changed. the stored rotations are retried in the background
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
    <SettingsApplePay class="mb-6" />

    <section class="w-full">
      <h2 class="text-center text-2xl">
        {{ $t('pages.settings.changePassword.title') }}
      </h2>
      <h3 class="text-muted mt-2 text-center text-lg">
        {{ $t('pages.settings.changePassword.description') }}
      </h3>
      <UForm
        ref="form"
        :schema="schema"
        :state="state"
        :disabled="loggedOut || unpaid"
        @submit="onSubmit"
        class="mt-6 w-full"
      >
        <UFormField
          required
          :label="$t('general.username')"
          :help="$t('pages.settings.changePassword.form.usernameHelp')"
        >
          <UInput
            :model-value="session?.username"
            autocomplete="username"
            disabled
            variant="subtle"
          />
        </UFormField>

        <UFormField
          required
          :label="$t('pages.settings.changePassword.form.password')"
          name="password"
          class="mt-2"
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

        <!-- the checkboxes are useless while the password can't change -->
        <UFormField name="noRecovery" v-if="!untrusted">
          <UCheckbox required v-model="state.noRecovery" size="xl" class="mt-2">
            <template #label>
              <i18n-t
                scope="global"
                keypath="pages.signup.form.noRecovery"
                tag="span"
              >
                <template v-slot:more>
                  <NaitoOneLink
                    page="noPasswordRecovery"
                    :tooltip="$t('general.noPasswordRecoveryTooltip')"
                    >{{ $t('general.learnMore') }}</NaitoOneLink
                  >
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
          :loading="!cannotChange && (busy || waitForRotations)"
          :disabled="cannotChange"
          block
          type="submit"
          class="mt-6"
          >{{ $t('pages.settings.changePassword.title') }}</UButton
        >
        <UTooltip arrow :text="$t('pages.settings.deleteAccount.description')">
          <UButton
            type="button"
            block
            color="error"
            variant="soft"
            icon="material-symbols:delete-outline-rounded"
            :disabled="!session"
            class="mt-3"
            @click="deleting = true"
            >{{ $t('pages.settings.deleteAccount.title') }}</UButton
          >
        </UTooltip>
      </UForm>
    </section>

    <AlertUntrustedDevice class="mt-6 mb-3" v-if="untrusted" />

    <SettingsSupportProof class="mt-3 mb-6" />

    <SettingsTips class="mb-6" />

    <SettingsDemoWallets class="mb-6" />

    <section class="w-full">
      <h2 class="text-center text-2xl">
        {{ $t('pages.settings.links.title') }}
      </h2>
      <ul class="mt-6 flex flex-col items-center gap-2">
        <li>
          <NaitoOneLink page="docs">{{
            $t('pages.settings.links.docs')
          }}</NaitoOneLink>
        </li>
        <li>
          <NaitoOneLink page="support">{{
            $t('pages.settings.links.support')
          }}</NaitoOneLink>
        </li>
        <li>
          <NaitoOneLink page="terms">{{
            $t('general.termsOfService')
          }}</NaitoOneLink>
        </li>
        <li>
          <NaitoOneLink page="privacy">{{
            $t('general.privacyPolicy')
          }}</NaitoOneLink>
        </li>
        <li>
          <NaitoOneLink v-if="buildStore" page="storeSubscriptions">{{
            $t('pages.settings.links.storeSubscriptions')
          }}</NaitoOneLink>
          <NaitoOneLink v-else page="payment">{{
            $t('pages.settings.links.payment')
          }}</NaitoOneLink>
        </li>
        <li>
          <NaitoOneLink page="legalNotice">{{
            $t('pages.settings.links.legalNotice')
          }}</NaitoOneLink>
        </li>
      </ul>
    </section>
  </div>
  <UModal
    v-model:open="open"
    :dismissible="!busy"
    :close="!busy"
    :title="
      busy
        ? $t('pages.settings.changePassword.confirm.changing')
        : $t('pages.settings.changePassword.confirm.title')
    "
  >
    <template #body>
      <div v-if="confirming" class="flex flex-col gap-3">
        <p v-if="preferences.apiAccess">
          {{ $t('pages.settings.changePassword.confirm.apiKeys') }}
        </p>
        <!-- we list everyone who keeps access, because the server could swap a peer for an old known-users entry whose keys it knows -->
        <i18n-t
          scope="global"
          v-if="shared.length > 0"
          keypath="pages.settings.changePassword.confirm.verify"
          tag="p"
        >
          <template v-slot:more>
            <NaitoOneLink
              page="knownUsers"
              :tooltip="$t('general.knownUsersTooltip')"
              >{{ $t('general.learnMore') }}</NaitoOneLink
            >
          </template>
        </i18n-t>
        <div v-for="wallet of shared" :key="wallet.walletId">
          <h3 class="mb-2 font-semibold">
            {{ $t('general.walletHeading', { name: wallet.name }) }}
          </h3>
          <WalletKeepAccess
            v-model:keep="keep"
            :issued="wallet.issued"
            :checks="checks"
            :disabled="busy"
          />
        </div>

        <template v-if="takingOver.length > 0">
          <UAlert
            color="warning"
            variant="soft"
            icon="material-symbols:warning-outline-rounded"
          >
            <template #description>
              <p>
                {{
                  $t('pages.settings.changePassword.confirm.takeOver', {
                    names: takingOver.map(({ name }) => `"${name}"`).join(', '),
                  })
                }}
              </p>
              <i18n-t
                scope="global"
                keypath="general.takeOverWarning"
                tag="p"
                class="mt-2 font-semibold"
              >
                <template v-slot:more>
                  <NaitoOneLink
                    page="keyRotations"
                    :tooltip="$t('general.keyRotationsTooltip')"
                    >{{ $t('general.learnMore') }}</NaitoOneLink
                  >
                </template>
              </i18n-t>
            </template>
          </UAlert>
          <UCheckbox
            v-model="understoodTakeOver"
            size="xl"
            :disabled="busy"
            :label="$t('general.takeOverUnderstand')"
          />
        </template>
        <p v-if="leftRotating.length > 0">
          {{
            $t('pages.settings.changePassword.confirm.leftRotating', {
              ids: leftRotating.join(', '),
            })
          }}
        </p>
        <p>{{ $t('general.rotationDuration') }}</p>

        <!-- with nothing to confirm, we show the buttons only after a failure, to try again -->
        <div v-if="!progress && !(busy && nothingToConfirm)" class="flex gap-2">
          <UButton
            color="neutral"
            block
            variant="subtle"
            :disabled="busy"
            @click="confirming = null"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton
            block
            :loading="busy"
            :disabled="takingOver.length > 0 && !understoodTakeOver"
            @click="onConfirm"
          >
            {{ $t('general.confirm') }}
          </UButton>
        </div>
        <div
          v-else
          class="stripes stripes-scroll bg-good flex h-9 w-full items-center justify-center rounded-md"
        >
          <span class="z-10 text-center"> {{ progress }} </span>
        </div>
        <PendingUploads v-if="busy" />
      </div>
    </template>
  </UModal>
  <SettingsDeleteAccountModal v-model:open="deleting" />
</template>
