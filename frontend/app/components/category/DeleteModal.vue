<script setup lang="ts">
// deleting a category deletes its whole branch. what the branch holds moves to a category the user picks
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import {
  categoryContents,
  categorySubtree,
  deleteCategory,
  recordCategories,
} from '~/lib/categories'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  categories: schema.Category[]
  /**
   * Category being deleted. Null when the modal is closed
   */
  category: schema.Category | null
  /**
   * Id of the wallet's Missing category. Proposed as destination when deleting a top-level category
   */
  missingId: string | null
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t, locale } = useI18n()
const failed = useErrorToast()

const branch = computed(() =>
  categorySubtree(props.categories, props.category ? [props.category.id] : []),
)

const descendants = computed(() =>
  props.categories.filter(
    (one) => branch.value.has(one.id) && one.id !== props.category?.id,
  ),
)

/**
 * Categories the contents of the branch can move to. Excludes the branch and the transfers category
 */
const destinations = computed(() =>
  recordCategories(props.categories).filter((one) => !branch.value.has(one.id)),
)

const destination = ref<string | null>(null)

/**
 * What the branch holds, without deleted rows. Null while we count
 */
const contents = ref<Awaited<ReturnType<typeof categoryContents>> | null>(null)

const empty = computed(
  () =>
    !!contents.value &&
    Object.values(contents.value).every((held) => held === 0),
)

watch(open, async (isOpen) => {
  contents.value = null
  if (!isOpen || !props.category) {
    return
  }
  // we propose the parent, or Missing when the parent is unknown or can't take records
  const proposed = [props.category.categoryId, props.missingId].find((id) =>
    destinations.value.some((one) => one.id === id),
  )
  destination.value = proposed ?? null
  await count()
})

async function count() {
  const id = props.category?.id
  const counted = await categoryContents(db, [...branch.value])
  // the modal may have closed or moved to another category while we counted
  if (open.value && props.category?.id === id) {
    contents.value = counted
  }
}

const moveLabel = computed(() => {
  const { records = 0, planned = 0, budgets = 0 } = contents.value ?? {}
  if (planned === 0 && budgets === 0) {
    return t('components.categoryDeleteModal.movingRecords', records)
  }
  if (records === 0 && budgets === 0) {
    return t('components.categoryDeleteModal.movingPlanned', planned)
  }
  if (records === 0 && planned === 0) {
    return t('components.categoryDeleteModal.movingBudgets', budgets)
  }
  const parts = [
    [records, t('components.categoryDeleteModal.records', records)],
    [planned, t('components.categoryDeleteModal.planned', planned)],
    [budgets, t('components.categoryDeleteModal.budgets', budgets)],
  ] as const
  return t('components.categoryDeleteModal.movingSeveral', {
    contents: new Intl.ListFormat(locale.value, { type: 'conjunction' }).format(
      parts.filter(([held]) => held > 0).map(([, text]) => text),
    ),
  })
})

const busy = ref(false)

async function onDelete() {
  if (!props.category || busy.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    await deleteCategory(
      props.category.id,
      empty.value ? null : destination.value,
    )
    open.value = false
  } catch (e) {
    failed(t('components.categoryDeleteModal.failed'), e)
    // sync may have filed something under the branch since we counted
    await count()
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      $t('components.categoryDeleteModal.title', {
        name: category?.name ?? '',
      })
    "
  >
    <template #body>
      <template v-if="descendants.length > 0">
        <p>{{ $t('components.categoryDeleteModal.branch') }}</p>
        <ul class="mt-2 flex flex-wrap gap-2">
          <li
            v-for="one of descendants"
            :key="one.id"
            class="bg-elevated flex items-center gap-2 rounded-full py-1 ps-1 pe-3"
          >
            <CategoryIcon :icon="one.icon" :color="one.color" class="size-6" />
            {{ one.name }}
          </li>
        </ul>
      </template>

      <UFormField
        v-if="contents && !empty"
        required
        :label="moveLabel"
        :class="descendants.length > 0 && 'mt-4'"
      >
        <CategoryPicker
          v-model="destination"
          :categories="destinations"
          :title="$t('components.categoryDeleteModal.destination')"
        />
      </UFormField>

      <div
        class="flex gap-2"
        :class="(descendants.length > 0 || (contents && !empty)) && 'mt-6'"
      >
        <UButton
          type="button"
          color="neutral"
          block
          variant="subtle"
          @click="open = false"
        >
          {{ $t('general.cancel') }}
        </UButton>
        <UButton
          color="error"
          block
          :loading="busy || !contents"
          :disabled="Boolean(contents && !empty && !destination)"
          @click="onDelete"
        >
          {{ $t('general.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
