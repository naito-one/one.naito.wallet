<script setup lang="ts">
import type { deposits } from '~/lib/client'
import { formatTransactionId, printPage } from '~/utils'

/**
 * A deposit paid by hand, and how the user pays it
 */
export interface Instructions {
  method: 'iban' | 'cash'
  deposit: deposits.DepositView
}

const target = defineModel<Instructions | null>({ required: true })

const open = useTargetModal(target)
useModalHistory(open)

const { t, tm } = useI18n()
const { deposit } = useRuntimeConfig().public

// each method has its own number of steps, so we read them from the locale
const steps = computed(() =>
  target.value
    ? Object.keys(
        tm(`components.depositInstructionsModal.${target.value.method}.steps`),
      )
    : [],
)

const transactionId = computed(() =>
  formatTransactionId(target.value?.deposit.transactionId ?? ''),
)

function print() {
  void printPage(t('components.depositInstructionsModal.cash.title'))
}

// payment details the user copies into their e-banking
const fields = computed(() => {
  if (!target.value) return []
  const key = 'components.depositInstructionsModal'
  return [
    {
      label: t(`${key}.transactionId`),
      shown: transactionId.value,
      mono: true,
    },
    ...(target.value.method === 'iban'
      ? [
          {
            label: t('components.depositModal.method.iban.name'),
            shown: deposit.iban,
            mono: true,
          },
        ]
      : []),
    { label: t(`${key}.holder`), shown: deposit.holder },
    { label: t(`${key}.street`), shown: deposit.street },
    // Nuxt parses a numeric NUXT_PUBLIC_* variable into a number, whatever the config's default says
    { label: t(`${key}.number`), shown: String(deposit.number) },
    { label: t(`${key}.postcode`), shown: String(deposit.postcode) },
    { label: t(`${key}.city`), shown: deposit.city },
    { label: t(`${key}.country`), shown: deposit.country },
  ]
})
</script>
<template>
  <UModal
    v-model:open="open"
    :title="
      target?.method === 'cash'
        ? t('components.depositInstructionsModal.cash.title')
        : t('components.depositInstructionsModal.iban.title')
    "
  >
    <template #body>
      <div v-if="target" class="space-y-4">
        <ol class="list-decimal space-y-1 ps-5">
          <li v-for="step in steps" :key="step">
            {{
              t(
                `components.depositInstructionsModal.${target.method}.steps.${step}`,
              )
            }}
          </li>
        </ol>
        <dl
          class="border-default divide-default divide-y rounded-md border text-sm"
        >
          <div
            v-for="field in fields"
            :key="field.label"
            class="flex items-center gap-2 py-1 ps-3 pe-1"
          >
            <dt class="text-muted w-28 shrink-0">{{ field.label }}</dt>
            <dd
              class="wrap-break-words min-w-0 flex-1"
              :class="{ 'font-mono': field.mono }"
            >
              {{ field.shown }}
            </dd>
            <CopyButton :value="field.shown" />
          </div>
        </dl>
        <p>{{ t('components.depositInstructionsModal.showAgain') }}</p>
      </div>
      <div class="mt-6 flex flex-col gap-2">
        <UTooltip
          v-if="target?.method === 'cash'"
          arrow
          :text="t('components.depositInstructionsModal.cash.printTooltip')"
        >
          <UButton
            color="secondary"
            icon="material-symbols:print-outline-rounded"
            block
            @click="print"
          >
            {{ t('components.depositInstructionsModal.cash.print') }}
          </UButton>
        </UTooltip>
        <UButton color="neutral" variant="subtle" block @click="open = false">
          {{ t('general.close') }}
        </UButton>
      </div>
    </template>
  </UModal>
  <DepositSlip
    v-if="target?.method === 'cash'"
    :transaction-id="transactionId"
  />
</template>
