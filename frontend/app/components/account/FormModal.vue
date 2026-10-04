<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import * as schema from '~/db/schema'
import { createAccount, updateAccount, CURRENCIES } from '~/lib/accounts'
import { toMoney } from '~/lib/money'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{
  walletId: string
  /**
   * The account being edited, or null to create one
   */
  account: schema.Account | null
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()

// an existing account's opening balance is an ordinary record, which the user edits in the record list, so the field is only offered while creating one
const creating = computed(() => props.account === null)

const formSchema = computed(() =>
  z.object({
    name: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    color: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    // not an enum: an account synced from another device may name a currency this version does not offer, and editing it must not silently change it
    currency: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    openingBalance: z.coerce.number({ error: t('validation.number') }),
    openingBalanceDate: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>(blank())

function blank(): Schema {
  return {
    name: '',
    color: '#bf1e4e',
    currency: CURRENCIES[0],
    openingBalance: 0,
    openingBalanceDate: localInput(DateTime.now()),
  }
}

/**
 * A moment as a `datetime-local` input writes it: no zone, no seconds
 */
function localInput(moment: DateTime) {
  return moment
    .set({ second: 0, millisecond: 0 })
    .toISO({ includeOffset: false, suppressSeconds: true })!
}

watch(open, () => {
  Object.assign(state, blank())
  if (props.account) {
    state.name = props.account.name
    state.color = props.account.color
    state.currency = props.account.currency
  }
})

const currencyItems = computed(() =>
  CURRENCIES.map<{ value: string; label: string }>((currency) => ({
    value: currency,
    label: `${t(`general.currencies.${currency}`)} (${currency})`,
  })),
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
    const input = {
      name: state.name,
      color: state.color,
      currency: state.currency,
    }
    if (props.account) {
      await updateAccount(props.account.id, input)
    } else {
      await createAccount(
        props.walletId,
        input,
        state.openingBalance === 0
          ? null
          : {
              value: toMoney(state.openingBalance),
              datetime: DateTime.fromISO(state.openingBalanceDate).toJSDate(),
            },
      )
    }
    open.value = false
  } catch (e) {
    failed(t('components.accountFormModal.failed'), e)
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
        ? $t('components.accountFormModal.create')
        : $t('components.accountFormModal.update')
    "
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField
          required
          :label="$t('components.accountFormModal.name')"
          name="name"
        >
          <UInput
            v-model="state.name"
            autofocus
            :placeholder="$t('components.accountFormModal.namePlaceholder')"
          />
        </UFormField>

        <UFormField
          required
          :label="$t('components.accountFormModal.color')"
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

        <UFormField
          required
          :label="$t('components.accountFormModal.currency')"
          name="currency"
          class="mt-2"
        >
          <USelect v-model="state.currency" :items="currencyItems" />
        </UFormField>

        <template v-if="creating">
          <UFormField
            :label="$t('components.accountFormModal.openingBalance')"
            :description="
              $t('components.accountFormModal.openingBalanceDescription')
            "
            name="openingBalance"
            class="mt-2"
          >
            <UInput v-model="state.openingBalance" type="number" step="0.01" />
          </UFormField>

          <UFormField
            required
            :label="$t('components.accountFormModal.openingBalanceDate')"
            name="openingBalanceDate"
            class="mt-2"
          >
            <UInput v-model="state.openingBalanceDate" type="datetime-local" />
          </UFormField>
        </template>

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
                ? $t('components.accountFormModal.create')
                : $t('components.accountFormModal.update')
            }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
