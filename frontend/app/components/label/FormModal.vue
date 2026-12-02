<script setup lang="ts">
import * as z from 'zod'
import * as schema from '~/db/schema'
import {
  createLabel,
  LABEL_NAME_MAX,
  labelColor,
  updateLabel,
} from '~/lib/labels'
import { coercedString, noOpenAutoFocus, runAfterRedraw } from '~/utils'

const props = defineProps<{
  walletId: string
  /**
   * The label being edited, or null to create one
   */
  label: schema.Label | null
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()
const failed = useErrorToast()

const creating = computed(() => props.label === null)

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().max(LABEL_NAME_MAX, {
        error: t('validation.maxLength', {
          max: LABEL_NAME_MAX,
        }),
      }),
    ),
    // empty while the colour follows the name
    color: z.string(),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>(blank())

function blank(): Schema {
  return { name: '', color: '' }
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
    const input = {
      name: state.name,
      color: state.color || labelColor(state.name),
    }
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
    :content="creating ? undefined : noOpenAutoFocus"
    :title="creating ? $t('general.createLabel') : $t('general.editLabel')"
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField required :label="$t('general.name')" name="name">
          <UInput
            v-model="state.name"
            :autofocus="creating"
            :placeholder="$t('components.labelFormModal.namePlaceholder')"
          />
        </UFormField>

        <UFormField :label="$t('general.color')" name="color" class="mt-2">
          <ColorInput
            v-model="state.color"
            :fallback="labelColor(state.name)"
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
          <UButton type="submit" block :loading="busy">
            {{ creating ? $t('general.createLabel') : $t('general.editLabel') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
