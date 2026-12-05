<script setup lang="ts">
import {
  closeDatabase,
  drainDatabase,
  pg,
  whenDatabaseReady,
} from '~/db/database'
import type {
  BenchmarkReport,
  BenchmarkRequest,
  StorageName,
} from '~/db/benchmark'

const { $sync } = useNuxtApp()

const open = ref(false)
useModalHistory(open)

const scale = ref(1)
const running = ref(false)
const lines = ref<string[]>([])
const closed = ref(false)

function reload() {
  location.reload()
}

const STORAGES: StorageName[] = ['Memory', 'IndexedDB', 'OPFS']

async function run() {
  running.value = true
  await whenDatabaseReady()
  const dump = await pg.dumpDataDir('none')
  // a phone runs out of memory with two databases open, so the app's own stays closed until the page reloads
  await $sync.stop()
  await drainDatabase()
  await closeDatabase()
  closed.value = true
  lines.value = [
    navigator.userAgent,
    `copy of the local database: ${(dump.size / 1024 / 1024).toFixed(1)} MB`,
  ]
  for (const storage of STORAGES) {
    await benchInWorker({ dump, scale: scale.value, storage })
  }
  running.value = false
}

/**
 * Time one storage in a worker of its own, and end the worker once it reported everything
 */
function benchInWorker(request: BenchmarkRequest): Promise<void> {
  const worker = new Worker(new URL('../../db/benchmark.ts', import.meta.url), {
    type: 'module',
  })
  return new Promise((resolve) => {
    worker.addEventListener(
      'message',
      (event: MessageEvent<BenchmarkReport>) => {
        if (event.data.line) {
          lines.value.push(event.data.line)
        }
        if (event.data.done) {
          worker.terminate()
          resolve()
        }
      },
    )
    worker.postMessage(request)
  })
}
</script>

<template>
  <UModal v-model:open="open" title="Database benchmark">
    <UButton
      color="neutral"
      variant="soft"
      icon="material-symbols:data-object-rounded"
    >
      Benchmark the database
    </UButton>

    <template #body>
      <div class="flex flex-col gap-4">
        <p class="text-muted text-sm">
          Copies the local database into memory, IndexedDB and OPFS, and times
          each. Copying the records ×N stands in for a larger wallet. The app's
          own database closes until you reload.
        </p>
        <div class="flex items-end gap-2">
          <UFormField label="Records ×N">
            <UInputNumber v-model="scale" :min="1" :max="200" />
          </UFormField>
          <UButton v-if="closed" :disabled="running" @click="reload">
            Reload
          </UButton>
          <UButton v-else :loading="running" @click="run">Run</UButton>
          <CopyButton v-if="lines.length" :value="lines.join('\n')" />
        </div>
        <pre
          v-if="lines.length"
          class="overflow-x-auto text-xs whitespace-pre-wrap"
          >{{ lines.join('\n') }}</pre>
      </div>
    </template>
  </UModal>
</template>
