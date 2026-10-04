<script setup lang="ts">
import * as z from 'zod'
import * as schema from '~/db/schema'
import { createLabel, updateLabel } from '~/lib/labels'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{
  walletId: string
  /**
   * The label being edited, or null to create one
   */
  label: schema.Label | null
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

const creating = computed(() => props.label === null)

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    color: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>(blank())

function blank(): Schema {
  return { name: '', color: '#206270' }
}

watch(open, () => {
  Object.assign(state, blank())
  if (props.label) {
    state.name = props.label.name
    state.color = props.label.color
  }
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
    const input = { name: state.name, color: state.color }
    if (props.label) {
      await updateLabel(props.label.id, input)
    } else {
      await createLabel(props.walletId, input)
    }
    open.value = false
  } catch (e) {
    failed(t('components.labelFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      creating
        ? $t('components.labelFormModal.create')
        : $t('components.labelFormModal.update')
    "
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField
          required
          :label="$t('components.labelFormModal.name')"
          name="name"
        >
          <UInput
            v-model="state.name"
            autofocus
            :placeholder="$t('components.labelFormModal.namePlaceholder')"
          />
        </UFormField>

        <UFormField
          required
          :label="$t('components.labelFormModal.color')"
          name="color"
          class="mt-2"
        >
          <UPopover>
            <UButton color="neutral" variant="subtle">
              <span
                class="size-4 rounded-full"
                :style="{ backgroundColor: state.color }"
              />
              {{ state.color }}
            </UButton>
            <template #content>
              <UColorPicker v-model="state.color" class="p-2" />
            </template>
          </UPopover>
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
          <UButton type="submit" block :loading="busy">
            {{
              creating
                ? $t('components.labelFormModal.create')
                : $t('components.labelFormModal.update')
            }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
