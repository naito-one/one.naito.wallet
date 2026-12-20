import type { Payment, PaymentAccount, PaymentQueue } from './payments'

// the folder `PaymentIntents.swift` shares with the app, in Library. `AppDelegate.swift` keeps it out of iCloud backups unless the user opted in
const FOLDER = 'Payments'
const QUEUE = `${FOLDER}/queue`
const ACCOUNTS = `${FOLDER}/accounts.json`

/**
 * A payment as `PaymentIntents.swift` writes it
 */
type StoredPayment = Omit<Payment, 'at'> & { at: string }

async function filesystem() {
  const { Directory, Encoding, Filesystem } =
    await import('@capacitor/filesystem')
  return { directory: Directory.Library, encoding: Encoding.UTF8, Filesystem }
}

/**
 * Returns true in the iOS app, the only one with the Apple Pay actions. Also true for its development builds in a desktop browser, where `DevQueuePayments` fills the queue
 */
export async function hasPaymentActions(): Promise<boolean> {
  if (import.meta.native !== 'ios') {
    return false
  }
  const { Capacitor } = await import('@capacitor/core')
  return Capacitor.getPlatform() === 'ios' || import.meta.appEnv !== 'prod'
}

/**
 * Returns the iOS version where the phone can run the automation that calls the actions, or null
 */
export async function automationVersion(): Promise<number | null> {
  if (!(await hasPaymentActions())) {
    return null
  }
  const { Capacitor } = await import('@capacitor/core')
  // a development build in a desktop browser acts as the oldest iOS that can run it
  if (Capacitor.getPlatform() !== 'ios') {
    return 17
  }
  const version = Number(/OS (\d+)_/.exec(navigator.userAgent)?.[1] ?? 0)
  // the Wallet trigger of automations came with iOS 17
  return version >= 17 ? version : null
}

/**
 * The payments the Apple Pay actions queued, one file each
 */
export const paymentFiles: PaymentQueue = {
  async list() {
    const { directory, encoding, Filesystem } = await filesystem()
    let names: string[]
    try {
      names = (await Filesystem.readdir({ path: QUEUE, directory })).files
        .map((file) => file.name)
        .filter((name) => name.endsWith('.json'))
    } catch {
      // the actions create the folder with the first payment
      return []
    }
    const payments: Payment[] = []
    for (const name of names) {
      try {
        const { data } = await Filesystem.readFile({
          path: `${QUEUE}/${name}`,
          directory,
          encoding,
        })
        const stored = JSON.parse(data as string) as StoredPayment
        payments.push({ ...stored, at: new Date(stored.at) })
      } catch (e) {
        // the actions write each file at once, so a broken one stays broken. It stays queued, and we keep reading the others
        console.error(`Failed to read the queued payment ${name}`, e)
      }
    }
    return payments
  },
  async remove(ids) {
    const { directory, Filesystem } = await filesystem()
    for (const id of ids) {
      const path = `${QUEUE}/${id}.json`
      try {
        await Filesystem.deleteFile({ path, directory })
      } catch (e) {
        // another tab, or another run, may have taken it off already
        const gone = await Filesystem.stat({ path, directory }).then(
          () => false,
          () => true,
        )
        if (!gone) {
          throw e
        }
      }
    }
  },
}

/**
 * Queue payments the way the actions do, to try the flow in development
 */
export async function queuePayments(payments: Payment[]) {
  const { directory, encoding, Filesystem } = await filesystem()
  for (const payment of payments) {
    const stored: StoredPayment = { ...payment, at: payment.at.toISOString() }
    await Filesystem.writeFile({
      path: `${QUEUE}/${payment.id}.json`,
      directory,
      data: JSON.stringify(stored),
      encoding,
      recursive: true,
    })
  }
  window.dispatchEvent(new Event('nt1:payment'))
}

/**
 * Store the accounts the actions offer
 */
export async function writePaymentAccounts(accounts: PaymentAccount[]) {
  const { directory, encoding, Filesystem } = await filesystem()
  await Filesystem.writeFile({
    path: ACCOUNTS,
    directory,
    data: JSON.stringify(accounts),
    encoding,
    recursive: true,
  })
}

/**
 * Forget the queued payments and the accounts the actions offer. Called when the session ends, so the next user of the phone never sees them
 */
export async function forgetPayments() {
  if (!(await hasPaymentActions())) {
    return
  }
  const { directory, Filesystem } = await filesystem()
  // the folder itself stays, since `AppDelegate.swift` marks it for backups at launch
  await Promise.allSettled([
    Filesystem.rmdir({ path: QUEUE, directory, recursive: true }),
    Filesystem.deleteFile({ path: ACCOUNTS, directory }),
  ])
}
