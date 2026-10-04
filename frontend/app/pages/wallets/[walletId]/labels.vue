<script setup lang="ts">
import * as schema from '~/db/schema'
import { useBlackText } from '~/utils'

definePageMeta({
  layout: 'wallet',
  sync: ['labels'],
})

const route = useRoute()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { labels, query } = useWalletLabels(walletId)

const loading = useFirstSync(['labels'], query)

const creating = ref(false)
const editing = ref<schema.Label | null>(null)
const deleting = ref<schema.Label | null>(null)

const editingOpen = useTargetModal(editing)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <USkeleton v-if="loading && labels.length === 0" class="h-24 w-full" />

    <ul class="flex w-full flex-col gap-2">
      <li v-for="label of labels" :key="label.id" class="flex gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          class="grow p-3"
          @click="editing = label"
        >
          <span
            class="rounded-lg px-3 py-1 text-sm"
            :style="{ backgroundColor: label.color }"
            :class="useBlackText(label.color) ? 'text-black' : 'text-white'"
          >
            {{ label.name }}
          </span>
          <UIcon
            name="material-symbols:edit-outline-rounded"
            class="ml-auto shrink-0 text-lg"
          />
        </UButton>
        <UButton
          icon="material-symbols:delete-outline-rounded"
          color="error"
          variant="ghost"
          square
          class="p-3"
          :aria-label="$t('general.delete')"
          @click="deleting = label"
        />
      </li>
    </ul>

    <UButton block @click="creating = true">
      {{ $t('pages.wallets-walletId-labels.create') }}
    </UButton>

    <LabelFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :label="null"
    />

    <LabelFormModal
      v-model:open="editingOpen"
      :wallet-id="walletId"
      :label="editing"
    />

    <LabelDeleteModal v-model="deleting" />
  </div>
</template>
