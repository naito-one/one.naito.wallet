<script setup lang="ts">
import * as z from 'zod'
import { routeWalletKey } from '~/composables/useMainCurrency'
import * as schema from '~/db/schema'
import {
  categorySubtree,
  createCategory,
  defaultNameOf,
  defaultNames,
  TRANSFERS,
  updateCategory,
  type CategoryInput,
} from '~/lib/categories'
import {
  coercedString,
  colorField,
  nameColor,
  noOpenAutoFocus,
  runAfterRedraw,
} from '~/utils'

const props = defineProps<{
  walletId: string
  categories: schema.Category[]
  /**
   * Category being edited. Null to create one
   */
  category: schema.Category | null
  /**
   * Parent of a new category
   */
  parentId?: string | null
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()
const failed = useErrorToast()

const creating = computed(() => props.category === null)

// the wallet needs this category, so the user can't delete it
const keyed = computed(() => Boolean(props.category?.key))

// records show "Transfer" instead of this category's name, so the user can't rename it
const namedByApp = computed(() => props.category?.key === TRANSFERS)

const wallet = inject(routeWalletKey)!

const defaults = computed(() =>
  wallet.value ? defaultNames(wallet.value.idKey) : new Map(),
)

// English name and translation key, when the category is one of the defaults
const defaultName = computed(() =>
  props.category ? defaults.value.get(props.category.id) : undefined,
)

const translatedName = computed(
  () => defaultName.value && t(`categories.${defaultName.value.nameKey}`),
)

const formSchema = computed(() =>
  z.object({
    // an empty name keeps the default one
    name: defaultName.value
      ? z.string()
      : coercedString.pipe(
          z.string().nonempty({ error: t('validation.nonempty') }),
        ),
    color: z.string(),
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
    // a new sub-category starts with its parent's colour
    color:
      props.categories.find((one) => one.id === props.parentId)?.color ?? '',
    icon: 'material-symbols:apps',
    categoryId: props.parentId ?? null,
  }
}

watch(open, () => {
  Object.assign(state, blank())
  if (props.category) {
    // an empty name shows the default one as placeholder
    state.name = defaultNameOf(props.category, defaults.value)
      ? ''
      : props.category.name
    state.color = colorField(props.category.color, props.category.name)
    state.icon = props.category.icon
    state.categoryId = props.category.categoryId
  }
})

/**
 * Possible parents of the category. Excludes itself and its descendants
 */
const parents = computed(() => {
  const below = categorySubtree(
    props.categories,
    props.category ? [props.category.id] : [],
  )
  return props.categories.filter((one) => !below.has(one.id))
})

const parent = computed(() =>
  props.categories.find((one) => one.id === state.categoryId),
)

// the default name is stored in English, so the translation keeps following the user's language
const storedName = computed(() => state.name || defaultName.value?.name || '')

const colorDiffers = computed(
  () =>
    parent.value !== undefined &&
    (state.color || nameColor(storedName.value)).toLowerCase() !==
      parent.value.color.toLowerCase(),
)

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
      name: storedName.value,
      color: state.color || nameColor(storedName.value),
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
    :content="noOpenAutoFocus"
    :title="
      creating ? $t('general.createCategory') : $t('general.editCategory')
    "
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField
          :required="!defaultName"
          :label="$t('general.name')"
          name="name"
        >
          <UInput
            v-model="state.name"
            :placeholder="translatedName"
            :disabled="namedByApp"
            class="w-full"
          >
            <template v-if="translatedName && state.name" #trailing>
              <IconButton
                :label="$t('components.categoryFormModal.defaultName')"
                icon="material-symbols:close-rounded"
                color="neutral"
                variant="ghost"
                size="sm"
                class="p-0"
                @click="state.name = ''"
              />
            </template>
          </UInput>
        </UFormField>

        <UFormField :label="$t('general.color')" name="color" class="mt-2">
          <div class="flex gap-2">
            <ColorInput
              v-model="state.color"
              :fallback="nameColor(storedName)"
              class="grow"
            />
            <IconButton
              v-if="colorDiffers"
              type="button"
              :label="$t('components.categoryFormModal.parentColor')"
              square
              icon="material-symbols:colorize-outline-rounded"
              color="neutral"
              variant="ghost"
              @click="state.color = parent!.color"
            />
          </div>
        </UFormField>

        <UFormField
          required
          :label="$t('components.categoryFormModal.icon')"
          name="icon"
          class="mt-2"
        >
          <CategoryIconPicker v-model="state.icon" />
        </UFormField>

        <UFormField
          :label="$t('components.categoryFormModal.parent')"
          name="categoryId"
          class="mt-2"
        >
          <CategoryPicker
            v-model="state.categoryId"
            :categories="parents"
            :title="$t('components.categoryFormModal.parent')"
            :none-label="$t('components.categoryFormModal.noParent')"
          />
        </UFormField>

        <p v-if="keyed" class="text-muted mt-2 text-sm">
          {{
            namedByApp
              ? $t('components.categoryFormModal.named')
              : $t('components.categoryFormModal.keyed')
          }}
        </p>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="subtle"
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
