<script setup lang="ts">
import type { sync } from '~/lib/client'
import getRequestClient from '~/lib/getRequestClient'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { eq, gte } from 'drizzle-orm'
import { buildConflictUpdateColumns } from '~/lib/shared'

type StreamReturnType = Awaited<
  ReturnType<typeof sync.ServiceClient.prototype.syncStream>
>

// TODO: manage a last upload/download per sync table, either in local storage like now, or in PGlite as well (probably cleaner/more scalable)
const lastUpload = useLastUpload()
const lastDownload = useLastDownload()

const online = ref(false)
const sending = ref(false)
const stream = ref<StreamReturnType>()
let uploadAttemptDebounce: ReturnType<typeof setTimeout> | null = null

const showModal = ref(false)

// get all wallets stored locally, even those we don't have push access for anymore
// the UI will note this and propose to the user to push their own copy or delete the local wallet
const query = db.select().from(schema.wallet).orderBy(schema.wallet.created)

const wallets = liveIncrementalQuery<schema.Wallet>(query, 'id')
const editedWallet = ref<schema.Wallet | null>(null)

const echo = new Map<string, Date>()

function attemptUpload() {
  // if online, on every change, attempt to upload
  if (!online.value || uploadAttemptDebounce) {
    return
  }
  uploadAttemptDebounce = setTimeout(async () => {
    if (stream.value && online.value && !sending.value) {
      const newWallets = lastUpload.date.value
        ? await query.where(gte(schema.wallet.opTime, lastUpload.date.value))
        : await query

      for (let i = newWallets.length - 1; i >= 0; --i) {
        const inEcho = echo.get(newWallets[i]!.id)

        if (inEcho) {
          // get rid of it in the echo list
          echo.delete(newWallets[i]!.id)
          // only prevent echo if it's the exact same operation
          // FIXME: if two operations are made at the exact same time, one from another stream, it's possible we will ignore it here and echo the one made from this stream. the chance is very slim, it's a race condition
          if (inEcho.valueOf() === newWallets[i]!.opTime.valueOf()) {
            newWallets.splice(i, 1)
          }
        }
      }

      if (newWallets.length > 0) {
        // TODO: pagination, send only a few updates per request
        // TODO: refactor into a nice function that optionally can use the batch feature and can be awaited, where being resolved mean we got ack back. awaiting if not batch resolves after the send command completed
        // TODO: make it typed per table, instead of Stream's raw Row type
        // TODO: make it handle the encryption and date stringify
        try {
          sending.value = true
          await stream.value.send({
            rows: newWallets.map((x) => ({
              opTime: x.opTime.toJSON(),
              deleted: x.deleted,
              id: x.id,
              name: x.name,
              created: x.created.toJSON(),
            })),
          })
          lastUpload.now()
        } catch (e) {
          console.error(e)
          // reset last upload, to make sure we attempt to upload again everything, so nothing is missing on the server
          // TODO: as it stands, could be quite costly. Is it necessary ? Can't we just keep the current lastUpload and try again from there ?
          lastUpload.clear()
        } finally {
          sending.value = false
        }
      } else {
        lastUpload.now()
      }
    }
    uploadAttemptDebounce = null
  }, 500)
}

async function connect() {
  const isOnline = online.value
  if (stream.value) {
    stream.value.close()
  }

  // acts as a toggle. if we are online, then this function just closes the stream
  // TODO: this behavior is leftover from the old proof of concept
  if (isOnline) {
    return
  }

  stream.value = await getRequestClient()
    .with({ auth: { authorization: 'TODO: token flow' } })
    .sync.syncStream({
      domainId: 'TODO: user id',
      table: 'wallet',
      lastOnline: lastDownload.date.value?.toISOString() ?? undefined,
    })
  stream.value.socket.on('open', () => (online.value = true))
  stream.value.socket.on('close', (event) => {
    console.warn(event)
    online.value = false
  })
  stream.value.socket.on('error', console.error)
  usePing(stream.value.socket.ws).catch(console.error)

  for await (const incoming of stream.value) {
    if (incoming.rows.length === 0) {
      continue
    }
    // upsert all incoming todos. db trigger handles choosing the revision to keep
    try {
      await db
        .insert(schema.wallet)
        .values(
          incoming.rows.map((x) => {
            const opTime = new Date(x.opTime)
            // side effect ! keep track of changes to avoid echoing back
            echo.set(x.id, opTime)

            return {
              opTime,
              deleted: x.deleted,
              id: x.id,
              name: x.name,
              created: new Date(x.created),
            }
          }),
        )
        .onConflictDoUpdate({
          target: schema.wallet.id,
          set: buildConflictUpdateColumns(schema.wallet),
        })
      lastDownload.now()
    } catch (e) {
      console.error(e)
      // close on fail, otherwise the server will never send again what we failed to get (if next download works, lastDownload will be set and we won't get that data again)
      stream.value.close()
    }
  }
}

// create used to open a modal in the original wallet-spa, and the actual creation happened inside another component. therefore it already requires the generalization of the code above to work in this synced-pg merge attempt
async function create() {
  if (!editedWallet.value) {
    return
  }
  const now = new Date()
  // TODO: make partial insert schemes where values with defaults are not required, so this can be typed correctly
  const row = {
    created: now,
    opTime: now,
    name: editedWallet.value.name,
  } as schema.Wallet

  try {
    await db.insert(schema.wallet).values(row).returning()
    editedWallet.value = null
  } catch (e) {
    console.error('Failed to insert', e)
    return
  }

  attemptUpload()
}

async function del(wallet: schema.Wallet) {
  wallet.deleted = true
  return update(wallet)
}

async function update(wallet: schema.Wallet) {
  const now = new Date()
  const row: schema.Wallet = { ...wallet, opTime: now }

  try {
    await db
      .update(schema.wallet)
      .set(row)
      .where(eq(schema.wallet.id, row.id))
      .returning()
  } catch (e) {
    console.error('Failed to update', e)
    return
  }

  attemptUpload()
}

// leftover from old proof of concept, useful only for testing
async function refresh() {
  await db.delete(schema.wallet)
  lastUpload.clear()
  lastDownload.clear()
}

watch(online, (is, was) => {
  if (was && !is) {
    // try to reconnect
    // TODO: try periodically instead, otherwise infinite loop
    // connect().catch(console.error);
  }
  if (is && !was) {
    attemptUpload()
  }
})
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
          @click="update(wallet)"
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
          @click="create()"
        >
          {{ $t('create.wallet') }}
        </button>
      </li>
    </ul>
    <div
      class="mt-auto mb-4 rounded-md bg-zinc-100 p-4 shadow-md dark:bg-zinc-900"
    >
      <ThemeSelector></ThemeSelector>
      <LocaleSelector></LocaleSelector>
    </div>
    <Teleport to="body">
      <BaseModal
        :header="editedWallet ? 'Update Wallet' : 'Create Wallet'"
        :show="showModal"
        @close="showModal = false"
      >
        <div class="p-4">
          <WalletForm
            :wallet="editedWallet"
            @done="showModal = false"
          ></WalletForm>
        </div>
      </BaseModal>
    </Teleport>
  </main>
</template>
