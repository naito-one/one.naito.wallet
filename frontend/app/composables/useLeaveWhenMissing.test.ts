import { effectScope, nextTick, ref } from 'vue'
import { expect, test } from 'vitest'
import useLeaveWhenMissing from './useLeaveWhenMissing'

test('leaves once when the item is missing, even when leaving reads and changes reactive state', async () => {
  // stands in for the toast list. Adding a toast reads the list at once and changes it on the next tick
  const toasts = ref<number[]>([])
  let leaves = 0
  let added: Promise<void> = Promise.resolve()
  function leave() {
    leaves++
    if (leaves > 10) {
      throw new Error('leaving again and again')
    }
    void toasts.value.length
    added = nextTick(() => {
      toasts.value = [...toasts.value, leaves]
    })
  }

  const scope = effectScope()
  scope.run(() => useLeaveWhenMissing(() => true, leave))
  await added
  await nextTick()
  scope.stop()

  expect(leaves).toBe(1)
})
