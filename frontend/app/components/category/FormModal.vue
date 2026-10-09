<script setup lang="ts">
// TODO: placeholder. the icon is typed in by hand, since picking one needs an icon browser and nuxt.config.ts only bundles the icons the defaults use
import * as z from 'zod'
import * as schema from '~/db/schema'
import {
  createCategory,
  TRANSFERS,
  updateCategory,
  type CategoryInput,
} from '~/lib/categories'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{
  walletId: string
  categories: schema.Category[]
  /**
   * The category being edited, or null to create one
   */
  category: schema.Category | null
  /**
   * The category a new one hangs under, which the categories page sets when creating a child
   */
  parentId?: string | null
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  delete: [category: schema.Category]
}>()

const { t } = useI18n()
const failed = useErrorToast()

const creating = computed(() => props.category === null)

// a category the wallet recognises by its key keeps that key, and is not the user's to delete
const keyed = computed(() => Boolean(props.category?.key))

// the record list shows "Transfer" and "Transfer outside" for this category rather than its name, so the name is the app's
const namedByApp = computed(() => props.category?.key === TRANSFERS)

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    color: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    icon: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    categoryId: z.string().nullable(),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>(blank())

function blank(): Schema {
  return {
    name: '',
    color: '#bf1e4e',
    icon: 'material-symbols:apps',
    categoryId: props.parentId ?? null,
  }
}

watch(open, () => {
  Object.assign(state, blank())
  if (props.category) {
    state.name = props.category.name
    state.color = props.category.color
    state.icon = props.category.icon
    state.categoryId = props.category.categoryId
  }
})

/**
 * The categories a category may hang under, which leaves out itself and everything below it
 */
const parentItems = computed(() => {
  const below = new Set<string>()
  if (props.category) {
    const collect = (id: string) => {
      below.add(id)
      for (const child of props.categories.filter(
        (one) => one.categoryId === id,
      )) {
        if (!below.has(child.id)) {
          collect(child.id)
        }
      }
    }
    collect(props.category.id)
  }
  return [
    { value: null, label: t('components.categoryFormModal.noParent') },
    ...props.categories
      .filter((one) => !below.has(one.id))
      .map((one) => ({ value: one.id, label: one.name })),
  ]
})

const busy = ref(false)

async function onSubmit() {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    const input: CategoryInput = {
      name: state.name,
      color: state.color,
      icon: state.icon,
      categoryId: state.categoryId,
    }
    if (props.category) {
      await updateCategory(props.category.id, input)
    } else {
      await createCategory(props.walletId, input)
    }
    open.value = false
  } catch (e) {
    failed(t('components.categoryFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      creating ? $t('general.createCategory') : $t('general.editCategory')
    "
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.name')" name="name">
          <UInput v-model="state.name" :disabled="namedByApp" autofocus />
        </UFormField>

        <UFormField
          required
          :label="$t('general.color')"
          name="color"
          class="mt-2"
        >
          <ColorInput v-model="state.color" />
        </UFormField>

        <UFormField
          required
          :label="$t('components.categoryFormModal.icon')"
          :description="$t('components.categoryFormModal.iconDescription')"
          name="icon"
          class="mt-2"
        >
          <UInput v-model="state.icon" :trailing-icon="state.icon" />
        </UFormField>

        <UFormField
          :label="$t('components.categoryFormModal.parent')"
          name="categoryId"
          class="mt-2"
        >
          <USelect v-model="state.categoryId" :items="parentItems" />
        </UFormField>

        <p v-if="keyed" class="text-muted mt-2 text-sm">
          {{
            namedByApp
              ? $t('components.categoryFormModal.named')
              : $t('components.categoryFormModal.keyed')
          }}
        </p>

        <UButton
          v-if="category && !keyed"
          type="button"
          color="error"
          variant="soft"
          block
          class="mt-4"
          @click="emit('delete', category)"
        >
          {{ $t('general.delete') }}
        </UButton>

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
          <UButton type="submit" block :loading="busy">
            {{
              creating
                ? $t('general.createCategory')
                : $t('general.editCategory')
            }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
