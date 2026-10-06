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

const editing = ref<schema.Label | null>(null)
const deleting = ref<schema.Label | null>(null)

const open = ref(false)

function openWith(account: schema.Label | null) {
  editing.value = account
  open.value = true
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <h2 class="mb-4 text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-labels.wallets-walletId-labels') }}
    </h2>
    <ul class="flex w-full flex-col gap-2">
      <template v-if="loading && labels.length === 0">
        <li>
          <USkeleton class="h-14 w-full" />
        </li>
        <li>
          <USkeleton class="h-14 w-full" />
        </li>
        <li>
          <USkeleton class="h-14 w-full" />
        </li>
      </template>

      <li
        v-if="!loading && labels.length === 0"
        class="text-muted flex h-14 items-center justify-center italic"
      >
        <p class="text-center">
          {{ $t('pages.wallets-walletId-labels.empty') }}
        </p>
      </li>

      <li
        v-for="label of labels"
        :key="label.id"
        class="bg-elevated flex rounded-md"
      >
        <UTooltip arrow :text="$t('general.editLabel')">
          <button
            class="flex h-14 w-0 grow items-center pr-0 pl-4"
            @click="openWith(label)"
          >
            <LabelBadge :label="label" />
            <UIcon
              class="ml-auto w-13 shrink-0"
              name="material-symbols:edit-outline-rounded"
            />
          </button>
        </UTooltip>
        <UTooltip arrow :text="$t('general.delete')">
          <UButton
            class="w-13 justify-center"
            color="neutral"
            variant="ghost"
            @click="deleting = label"
          >
            <UIcon name="material-symbols:delete-outline-rounded" />
          </UButton>
        </UTooltip>
      </li>
    </ul>

    <UButton class="mt-4" block @click="openWith(null)">
      {{ $t('general.createLabel') }}
    </UButton>
  </div>
  <LabelFormModal v-model:open="open" :wallet-id="walletId" :label="editing" />

  <LabelDeleteModal v-model="deleting" />
</template>
