<script setup lang="ts">
import * as schema from '~/db/schema'
import { matchesSearch } from '~/utils'

definePageMeta({
  layout: 'wallet',
  rememberQuery: true,
})

const route = useRoute()
const { t, locale } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

const { labels, query } = useWalletLabels(walletId)

const loading = useFirstSync(['labels'], query)

// the same tip on the categories and labels pages, so the user meets it on whichever they open first
useTip(
  'categories-labels',
  () => [
    {
      target: 'sorting-title',
      title: t('general.categoriesLabelsTip.title'),
      body: t('general.categoriesLabelsTip.body'),
    },
  ],
  () => !loading.value,
)

const text = useQueryParam('q', '')
const sort = useQueryParam('sort', 'name', ['name', 'recent'] as const)

const sortItems = computed(() =>
  (['name', 'recent'] as const).map((value) => ({
    value,
    label: t(`general.sorts.${value}`),
  })),
)

const shown = computed(() =>
  labels.value
    .filter((label) => matchesSearch(text.value, [label.name]))
    .sort(
      (one, other) =>
        (sort.value === 'recent'
          ? other.created.getTime() - one.created.getTime()
          : one.name.localeCompare(other.name, locale.value)) ||
        one.id.localeCompare(other.id),
    ),
)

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
    class="flex w-full grow flex-col items-center p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6"
  >
    <h2 class="mb-4 text-center text-lg font-medium" data-tip="sorting-title">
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
        v-else-if="labels.length > 0 && shown.length === 0"
        class="text-muted flex h-14 items-center justify-center italic"
      >
        <p class="text-center">
          {{ $t('pages.wallets-walletId-labels.noMatch') }}
        </p>
      </li>

      <li
        v-for="label of shown"
        :key="label.id"
        class="bg-elevated flex rounded-md"
      >
        <UTooltip arrow :text="$t('general.editLabel')">
          <button
            class="flex h-14 w-0 grow items-center ps-4 pe-0"
            @click="openWith(label)"
          >
            <LabelBadge :label="label" />
            <UIcon
              class="ms-auto w-13 shrink-0"
              name="material-symbols:edit-outline-rounded"
            />
          </button>
        </UTooltip>
        <IconButton
          :label="$t('general.delete')"
          class="w-13 justify-center"
          color="neutral"
          variant="ghost"
          @click="deleting = label"
          icon="material-symbols:delete-outline-rounded"
        />
      </li>
    </ul>

    <UTooltip arrow :text="$t('pages.wallets-walletId-labels.createTooltip')">
      <UButton class="mt-4" block @click="openWith(null)">
        {{ $t('general.createLabel') }}
      </UButton>
    </UTooltip>
  </div>
  <LabelFormModal v-model:open="open" :wallet-id="walletId" :label="editing" />

  <LabelDeleteModal v-model="deleting" />

  <FilterBar v-model:text="text" v-model:sort="sort" :sorts="sortItems" />
</template>
