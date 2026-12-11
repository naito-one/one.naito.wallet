import { until } from '@vueuse/core'
import { ref } from 'vue'

/**
 * True while the modal explaining the browser's persistent storage question is open
 */
export const explainingPersistence = ref(false)

/**
 * Ask the browser not to evict the local database when storage runs low. Resolves once the user closed the modal explaining it
 *
 * Some browsers, such as Firefox, ask the user first. So the web app opens a modal explaining that question, and asks from the click on its button. The Android and iOS apps ask at once, because their WebView never asks the user
 */
export async function keepStorage() {
  if (
    typeof navigator.storage?.persist !== 'function' ||
    (await navigator.storage.persisted())
  ) {
    return
  }
  if (import.meta.native) {
    await navigator.storage.persist()
    return
  }
  explainingPersistence.value = true
  await until(explainingPersistence).toBe(false)
}
