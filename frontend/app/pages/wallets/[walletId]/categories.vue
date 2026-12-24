<script setup lang="ts">
import { and, count, eq, getTableColumns, not } from 'drizzle-orm'
import { routeWalletKey } from '~/composables/useMainCurrency'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  categoriesMatching,
  categoryAncestors,
  categoryTree,
  defaultCategoryId,
  defaultNames,
  MISSING_PATH,
  shownCategoryName,
  type CategoryNode,
} from '~/lib/categories'
import { fromBase64, toBase64 } from '~/utils'

definePageMeta({
  layout: 'wallet',
  rememberQuery: true,
})

const route = useRoute()
const { t, locale } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)
const wallet = inject(routeWalletKey)!

// the categories with how many records each holds directly
const query = liveIncrementalQuery(
  () =>
    db
      .select({
        ...getTableColumns(schema.categories),
        records: count(schema.records.id).as('records'),
      })
      .from(schema.categories)
      .leftJoin(
        schema.records,
        and(
          eq(schema.records.categoryId, schema.categories.id),
          not(schema.records.deleted),
        ),
      )
      .where(
        and(
          eq(schema.categories.walletId, walletId.value),
          not(schema.categories.deleted),
        ),
      )
      .groupBy(schema.categories.id),
  schema.categories.id,
)

// kept as text, so a new wallet row with the same key compares equal and we don't derive the names again
const idKey = computed(() => wallet.value && toBase64(wallet.value.idKey))

// derived once per wallet, because it hashes every default category's path
const defaults = computed(() =>
  idKey.value ? defaultNames(fromBase64(idKey.value)) : new Map(),
)

const categories = computed(() =>
  (query.rows.value ?? [])
    .map((category) => ({
      ...category,
      name: shownCategoryName(category, defaults.value, t),
    }))
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name, locale.value) || a.id.localeCompare(b.id),
    ),
)

const loading = useFirstSync(['categories'], query)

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

const counts = computed(
  () => new Map(categories.value.map((one) => [one.id, one.records])),
)

const missingId = computed(() =>
  wallet.value ? defaultCategoryId(wallet.value.idKey, MISSING_PATH) : null,
)

// the categories the wallet can't be without, and their ancestors
const locked = computed(() => {
  const byId = new Map(categories.value.map((one) => [one.id, one]))
  return new Set(
    categories.value
      .filter((one) => one.key || one.id === missingId.value)
      .flatMap((one) => categoryAncestors(byId, one.id).map(({ id }) => id)),
  )
})

const text = useQueryParam('q', '')

const roots = computed(() =>
  categoryTree(categoriesMatching(categories.value, text.value)),
)

// the categories the wallet needs go last, so they aren't mistaken for the page's settings
const ownRoots = computed(() => roots.value.filter((root) => !root.key))
const neededRoots = computed(() => roots.value.filter((root) => root.key))

const editing = ref<CategoryNode | null>(null)
const editingOpen = useTargetModal(editing)

// the form needs the stored name, because it compares it with the English default name
const editingStored = computed(
  () => query.rows.value?.find((one) => one.id === editing.value?.id) ?? null,
)

const deleting = ref<CategoryNode | null>(null)
const deletingOpen = useTargetModal(deleting)

const creating = ref(false)
const parentId = ref<string | null>(null)

function create(parent: CategoryNode | null) {
  parentId.value = parent?.id ?? null
  creating.value = true
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-2 p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6"
  >
    <h2 class="mb-2 text-center text-lg font-medium" data-tip="sorting-title">
      {{ $t('pages.wallets-walletId-categories.wallets-walletId-categories') }}
    </h2>

    <template v-if="loading && categories.length === 0">
      <USkeleton class="h-14 w-full" />
      <USkeleton class="h-14 w-full" />
    </template>

    <p
      v-if="categories.length > 0 && roots.length === 0"
      class="text-muted flex h-14 items-center justify-center text-center italic"
    >
      {{ $t('pages.wallets-walletId-categories.noMatch') }}
    </p>

    <CategoryTree
      :roots="ownRoots"
      :counts="counts"
      :locked="locked"
      @edit="editing = $event"
      @create="create"
      @delete="deleting = $event"
    />

    <UTooltip
      arrow
      :text="$t('pages.wallets-walletId-categories.createTooltip')"
    >
      <UButton class="mt-2" block @click="create(null)">
        {{ $t('general.createCategory') }}
      </UButton>
    </UTooltip>

    <template v-if="neededRoots.length > 0">
      <h3 class="text-muted mt-6 self-start text-sm font-medium">
        {{ $t('pages.wallets-walletId-categories.needed') }}
      </h3>
      <CategoryTree
        :roots="neededRoots"
        :counts="counts"
        :locked="locked"
        @edit="editing = $event"
        @create="create"
        @delete="deleting = $event"
      />
    </template>

    <CategoryFormModal
      v-model:open="editingOpen"
      :wallet-id="walletId"
      :categories="categories"
      :category="editingStored"
    />

    <CategoryFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :categories="categories"
      :category="null"
      :parent-id="parentId"
    />

    <CategoryDeleteModal
      v-model:open="deletingOpen"
      :categories="categories"
      :category="deleting"
      :missing-id="missingId"
    />
  </div>

  <FilterBar v-model:text="text" />
</template>
