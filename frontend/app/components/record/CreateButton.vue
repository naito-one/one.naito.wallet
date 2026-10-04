<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { AccountWithBalance } from '~/composables/useWalletData'
import * as schema from '~/db/schema'

const props = defineProps<{
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
}>()

const { t } = useI18n()

const open = ref(false)
const asTransfer = ref(false)

function start(transfer: boolean) {
  asTransfer.value = transfer
  open.value = true
}

const items = computed<DropdownMenuItem[]>(() => [
  {
    label: t('components.recordCreateButton.record'),
    icon: 'material-symbols:receipt-long-outline-rounded',
    onSelect: () => start(false),
  },
  {
    label: t('components.recordCreateButton.transfer'),
    icon: 'material-symbols:sync-alt-outline-rounded',
    // a transfer moves money between two accounts, so one account is not enough
    disabled: props.accounts.length < 2,
    onSelect: () => start(true),
  },
])
</script>

<template>
  <UDropdownMenu :items="items">
    <UButton
      icon="material-symbols:add-rounded"
      size="xl"
      square
      class="fixed right-8 bottom-16 rounded-full shadow-lg print:hidden"
      :aria-label="$t('components.recordCreateButton.record')"
    />
  </UDropdownMenu>

  <RecordFormModal
    v-model:open="open"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :record="null"
    :record-labels="[]"
    :create-transfer="asTransfer"
  />
</template>
