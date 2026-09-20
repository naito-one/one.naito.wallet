import type { Ref } from 'vue'

/**
 * Open a modal while `target` holds what it acts on, and clear the target when it closes
 */
export default function useTargetModal<T>(target: Ref<T | null>) {
  return computed({
    get: () => target.value !== null,
    set: (open: boolean) => {
      if (!open) {
        target.value = null
      }
    },
  })
}
