<script setup lang="ts">
import { pg, whenDatabaseReady } from '~/db/database'
import type { BenchmarkReport, BenchmarkRequest } from '~/db/benchmark'

const open = ref(false)
useModalHistory(open)

const scale = ref(1)
const running = ref(false)
const lines = ref<string[]>([])

async function run() {
  running.value = true
  lines.value = []
  await whenDatabaseReady()
  const dump = await pg.dumpDataDir('none')
  const worker = new Worker(new URL('../../db/benchmark.ts', import.meta.url), {
    type: 'module',
  })
  worker.addEventListener('message', (event: MessageEvent<BenchmarkReport>) => {
    if (event.data.line) {
      lines.value.push(event.data.line)
    }
    if (event.data.done) {
      worker.terminate()
      running.value = false
    }
  })
  worker.postMessage({ dump, scale: scale.value } satisfies BenchmarkRequest)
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
          Copies the local database twice, into IndexedDB and into OPFS, and
          times both. Copying the records ×N stands in for a larger wallet.
        </p>
        <div class="flex items-end gap-2">
          <UFormField label="Records ×N">
            <UInputNumber v-model="scale" :min="1" :max="200" />
          </UFormField>
          <UButton :loading="running" @click="run">Run</UButton>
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
