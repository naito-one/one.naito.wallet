<script setup lang="ts">
// TODO: placeholder. deleting a category asks where everything filed under it goes, since a record and a planned payment must each name one
import * as schema from '~/db/schema'
import { deleteCategory, recordCategories } from '~/lib/categories'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  categories: schema.Category[]
  /**
   * The category being deleted, or null when the modal is closed
   */
  category: schema.Category | null
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

/**
 * Where the records and planned payments go. The category being deleted is not among them, and nor is the transfers category, which would turn every record moved there into a transfer
 */
const destinations = computed(() =>
  recordCategories(props.categories)
    .filter((one) => one.id !== props.category?.id)
    .map((one) => ({ value: one.id, label: one.name })),
)

const destination = ref('')

watch(open, () => {
  destination.value = destinations.value[0]?.value ?? ''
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
        <USelect v-model="destination" :items="destinations" />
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
