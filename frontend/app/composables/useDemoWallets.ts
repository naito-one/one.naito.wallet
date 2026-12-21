import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { createDemoWallet, type DemoKind } from '~/lib/wallet'
import { runAfterRedraw } from '~/utils'

/**
 * Demo wallets of this device, and the action that creates one and opens it
 */
export default function useDemoWallets() {
  const { t } = useI18n()
  const failed = useErrorToast()

  const { rows: demos } = liveIncrementalQuery(
    db.select().from(schema.demoWallets),
    schema.demoWallets.walletId,
  )
  /**
   * Kinds this device already has, since it holds at most one of each. Undefined until the query answers
   */
  const existing = computed(() =>
    demos.value ? new Set(demos.value.map((demo) => demo.kind)) : undefined,
  )

  /**
   * Kind being created, since generating it takes a moment
   */
  const creating = ref<DemoKind | null>(null)

  /**
   * Create a demo wallet of the given kind, then open it
   */
  async function create(kind: DemoKind) {
    if (creating.value) {
      return
    }
    creating.value = kind
    await runAfterRedraw()
    try {
      const walletId = await createDemoWallet(
        kind,
        t(`general.demo.kinds.${kind}`),
      )
      await navigateTo(`/wallets/${walletId}`)
    } catch (e) {
      failed(t('general.demo.failed'), e)
    } finally {
      creating.value = null
    }
  }

  return { demos, existing, creating, create }
}
