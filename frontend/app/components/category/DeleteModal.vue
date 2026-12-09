<script setup lang="ts">
// TODO: placeholder design. we ask where the category's records and planned payments go
import * as schema from '~/db/schema'
import { deleteCategory, recordCategories } from '~/lib/categories'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  categories: schema.Category[]
  /**
   * Category being deleted. Null when the modal is closed
   */
  category: schema.Category | null
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()
const failed = useErrorToast()

/**
 * Categories the records and planned payments can move to. Excludes the deleted category and the transfers category
 */
const destinations = computed(() =>
  recordCategories(props.categories).filter(
    (one) => one.id !== props.category?.id,
  ),
)

const destination = ref<string | null>(null)

watch(open, () => {
  destination.value = destinations.value[0]?.id ?? null
})

const busy = ref(false)

async function onDelete() {
  if (!props.category || !destination.value || busy.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    await deleteCategory(props.category.id, destination.value)
    open.value = false
  } catch (e) {
    failed(t('components.categoryDeleteModal.failed'), e)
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
      <p>
        {{ $t('components.categoryDeleteModal.explanation') }}
      </p>

      <UFormField
        required
        :label="$t('components.categoryDeleteModal.destination')"
        class="mt-4"
      >
        <CategoryPicker
          v-model="destination"
          :categories="destinations"
          :title="$t('components.categoryDeleteModal.destination')"
        />
      </UFormField>

      <div class="mt-6 flex gap-2">
        <UButton
          type="button"
          color="neutral"
          block
          variant="soft"
          @click="open = false"
        >
          {{ $t('general.cancel') }}
        </UButton>
        <UButton
          color="error"
          block
          :loading="busy"
          :disabled="!destination"
          @click="onDelete"
        >
          {{ $t('general.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
