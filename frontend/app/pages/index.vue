<script setup lang="ts">
import { eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { CURRENT_ACCOUNT_SUITE } from '~/lib/crypto/account'
import {
  CURRENT_AEAD_SUITE,
  CURRENT_KDF_SUITE,
  PRG,
} from '~/lib/crypto/primitives'
import { Buffer } from 'buffer'

definePageMeta({ sync: ['wallet'] })

const localePath = useLocalePath()
const session = useSession()
const keys = useAccountKeys()
const { status } = useNuxtApp().$sync

if (!session.value || !keys.value) {
  await navigateTo(localePath('/login'))
}

// every wallet stored locally, even those we don't have push access for anymore
// TODO: the UI will note this and propose to the user to push their own copy or delete the local wallet
const wallets = liveIncrementalQuery<schema.Wallet>(
  db
    .select()
    .from(schema.wallet)
    .where(not(schema.wallet.deleted))
    .orderBy(schema.wallet.created),
  'id',
)

const editedWallet = ref<{ id?: string; name: string } | null>(null)
const showModal = computed({
  get: () => editedWallet.value !== null,
  set: (open) => {
    if (!open) {
      editedWallet.value = null
    }
  },
})

/**
 * Store a wallet and grant ourselves access to it, which claims it on the server (docs/architecture.md)
 */
async function createWallet(name: string, userId: string) {
  const encoder = new TextEncoder()
  await db.transaction(async (tx) => {
    if (!keys.value) {
      // TODO: shouldn't happen, but handle anyways
      return
    }
    const [created] = await tx
      .insert(schema.wallet)
      .values({ name, created: new Date() })
      .returning({ id: schema.wallet.id })
    // TODO: Phase 3, wrap a new domain key for ourselves and sign the grant (docs/security-whitepaper.md, Section 8.1)

    const accessLevel = 'write'
    const grantedAt = new Date()
    const DOM_KEY_W = PRG(32)
    const bWalletId = encoder.encode(created!.id)
    const bUserId = encoder.encode(userId)
    const bAccessLevel = encoder.encode(accessLevel)
    const bGrantedAt = encoder.encode(grantedAt.toJSON())

    // encapsulate for ourselves
    const { secret, cipher } = CURRENT_ACCOUNT_SUITE.crypt.Encap(
      keys.value.crypt.publicKey,
    )
    const K_wrap = CURRENT_KDF_SUITE.KDF(secret, bWalletId, 32)
    const ENC_DOM_KEY = CURRENT_AEAD_SUITE.SymEnc(K_wrap, DOM_KEY_W)

    await tx.insert(schema.walletAccess).values({
      userId,
      walletId: created!.id,
      grantedBy: userId,
      accessLevel,
      grantedAt,
      cipherSuite: CURRENT_ACCOUNT_SUITE.cipherSuite, // TODO: needs to know about aead as well
      cipher,
      encDomainKey: ENC_DOM_KEY,
      signature: CURRENT_ACCOUNT_SUITE.sign.Sign(
        Buffer.concat([
          bWalletId,
          bUserId,
          keys.value.sign.publicKey,
          bAccessLevel,
          bGrantedAt,
        ]),
        keys.value.sign.secretKey,
      ),
    })
  })
}

async function save() {
  const edited = editedWallet.value
  if (!edited || !session.value) {
    return
  }
  try {
    if (edited.id) {
      await db
        .update(schema.wallet)
        .set({ name: edited.name })
        .where(eq(schema.wallet.id, edited.id))
    } else {
      await createWallet(edited.name, session.value.userId)
    }
    editedWallet.value = null
  } catch (e) {
    console.error('Failed to save wallet', e)
  }
}

async function del(wallet: schema.Wallet) {
  await db
    .update(schema.wallet)
    .set({ deleted: true })
    .where(eq(schema.wallet.id, wallet.id))
}
</script>

<template>
  <main class="flex h-screen flex-col items-center">
    <h1 class="mt-12 mb-4 flex items-center text-3xl">
      <i class="material-icons mr-2">account_balance_wallet</i> Wallet
    </h1>
    <span class="mb-8 text-center">{{ $t('home.select-wallet') }}</span>
    <ul class="flex w-full flex-col gap-2 p-4 sm:w-2/3 md:w-1/2 lg:w-1/3">
      <li
        v-for="wallet of wallets.rows.value"
        :key="wallet.id"
        class="nt-clickable flex rounded-md bg-zinc-100 transition-shadow hover:shadow-md dark:bg-zinc-900"
      >
        <RouterLink
          :to="`wallets/${wallet.id}`"
          class="nt-focus-ring w-0 grow truncate rounded-l-md p-4"
          >{{ wallet.name }}</RouterLink
        >
        <button
          class="material-icons nt-focus-ring p-4"
          @click="editedWallet = { id: wallet.id, name: wallet.name }"
        >
          edit
        </button>
        <button
          class="material-icons nt-focus-ring rounded-r-md p-4"
          @click="del(wallet)"
        >
          delete
        </button>
      </li>
      <li>
        <button
          class="nt-button wallet-primary w-full first-letter:uppercase"
          :disabled="!session"
          @click="editedWallet = { name: '' }"
        >
          {{ $t('create.wallet') }}
        </button>
      </li>
    </ul>
    <div
      class="mt-auto mb-4 rounded-md bg-zinc-100 p-4 text-sm shadow-md dark:bg-zinc-900"
    >
      <template v-if="session">
        {{ status.live }} streams live, {{ status.pending }} changes waiting to
        upload
      </template>
      <template v-else>Not logged in, nothing syncs</template>
    </div>
    <UModal
      v-model:open="showModal"
      :title="editedWallet?.id ? 'Update Wallet' : 'Create Wallet'"
    >
      <template #body>
        <form v-if="editedWallet" class="flex gap-2" @submit.prevent="save">
          <UInput v-model="editedWallet.name" class="grow" autofocus />
          <UButton type="submit" :disabled="!editedWallet.name">Save</UButton>
        </form>
      </template>
    </UModal>
  </main>
</template>
