import { and, eq, not } from 'drizzle-orm'
import * as schema from '~/db/schema'
import { db } from '~/db/database'
import {
  matchPeer,
  peerMismatch,
  recordPeer,
  removeRecord,
} from '~/lib/records'
import type { FormAccounts } from './useAccounts'

/**
 * Other side, in another wallet, of a transfer record the form edits
 */
export function usePeer(accounts: FormAccounts) {
  const { t } = useI18n()
  const failed = useErrorToast()
  const toast = useToast()
  const { $sync } = useNuxtApp()

  /**
   * Other side of the edited record when it was loaded. Null when there is none, or none this device holds
   */
  const peer = ref<schema.Record | null>(null)

  /**
   * True when the edited record links to a record in another wallet that this device may not hold yet. Saving the record then keeps the link
   */
  const peerUnknown = ref(false)

  /**
   * Stops waiting for the other wallet of the edited record when the form closes
   */
  let loading = new AbortController()

  function reset() {
    loading.abort()
    loading = new AbortController()
    peer.value = null
    peerUnknown.value = false
  }

  /**
   * Get the other side of a record transferred to another wallet. We first wait until this device downloaded what it can of that wallet. Also sets `peerUnknown`
   */
  async function load(record: schema.Record): Promise<schema.Record | null> {
    const walletId = record.peerWalletId
    const signal = loading.signal
    let settled = false
    if (walletId && !$sync.status.offline && (await holdsWallet(walletId))) {
      settled = await $sync
        .settle(['accounts', 'records'], [walletId], {
          everyRowOpened: true,
          signal,
        })
        .then(
          () => true,
          () => false,
        )
    }
    const pair = await recordPeer(db, record)
    if (!signal.aborted) {
      peerUnknown.value = !pair && !settled
    }
    return pair
  }

  async function holdsWallet(walletId: string): Promise<boolean> {
    const [wallet] = await db
      .select({ id: schema.wallets.id })
      .from(schema.wallets)
      .where(and(eq(schema.wallets.id, walletId), not(schema.wallets.deleted)))
    return Boolean(wallet)
  }

  /**
   * Get the other side and the name of its wallet. Null when the user can't write to that wallet
   */
  function writable() {
    const held = peer.value
    const other = held ? accounts.otherById.get(held.accountId) : undefined
    return held && other?.canWrite
      ? { held, walletName: other.walletName }
      : null
  }

  /**
   * After the user edited a record whose other side is in another wallet they can write to, offer to match that side to the edit, or to delete it if the record no longer goes there
   */
  async function offerChange(recordId: string) {
    const side = writable()
    if (!side) {
      return
    }
    const [stored] = await db
      .select({ peerId: schema.records.peerId })
      .from(schema.records)
      .where(eq(schema.records.id, recordId))
    if (stored?.peerId !== side.held.id) {
      offerDelete()
      return
    }
    if (!(await db.transaction((tx) => peerMismatch(tx, recordId)))) {
      return
    }
    toast.add({
      title: t('components.recordFormModal.matchPeer', {
        wallet: side.walletName,
      }),
      color: 'info',
      icon: 'material-symbols:info-outline-rounded',
      close: false,
      actions: [
        {
          label: t('components.recordFormModal.acceptMatchPeer'),
          size: 'md',
          onClick: () =>
            db
              .transaction((tx) => matchPeer(tx, recordId))
              .catch((e) => failed(t('components.recordFormModal.failed'), e)),
        },
        {
          label: t('components.recordFormModal.declinePeer'),
          size: 'md',
          color: 'neutral',
          variant: 'outline',
        },
      ],
    })
  }

  /**
   * Offer to delete the other side of a transfer to another wallet, after the user deleted the record or sent it somewhere else
   */
  function offerDelete() {
    const side = writable()
    if (!side) {
      return
    }
    toast.add({
      title: t('components.recordFormModal.deletePeer', {
        wallet: side.walletName,
      }),
      color: 'info',
      icon: 'material-symbols:info-outline-rounded',
      close: false,
      actions: [
        {
          label: t('components.recordFormModal.acceptDeletePeer'),
          size: 'md',
          onClick: () =>
            db
              .transaction((tx) => removeRecord(tx, side.held))
              .catch((e) =>
                failed(t('components.recordFormModal.deleteFailed'), e),
              ),
        },
        {
          label: t('components.recordFormModal.declinePeer'),
          size: 'md',
          color: 'neutral',
          variant: 'outline',
        },
      ],
    })
  }

  return reactive({ peer, peerUnknown, reset, load, offerChange, offerDelete })
}

export type FormPeer = ReturnType<typeof usePeer>
