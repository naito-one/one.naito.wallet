import type { MaybeRefOrGetter } from 'vue'
import { registeredTips, type TipId, type TipStep } from '~/lib/tips'

/**
 * Show a tip once `when` holds, unless the user already closed it. `TipHost` shows one tip at a time, so the others wait
 *
 * Call it in the component that owns the targets, so the tip goes away with them
 */
export default function useTip(
  id: TipId,
  steps: MaybeRefOrGetter<TipStep[]>,
  when: () => boolean = () => true,
) {
  // prerendering runs in Node, where the set would be shared by every page
  if (import.meta.server) {
    return
  }
  const tip = { id, steps, when }
  registeredTips.add(tip)
  onScopeDispose(() => registeredTips.delete(tip))
}
