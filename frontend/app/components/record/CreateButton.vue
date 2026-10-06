<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'

const props = defineProps<{
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
}>()

const openForm = ref(false)
const openMenu = ref(false)
const asTransfer = ref(false)

const menu = useTemplateRef('menu')

onClickOutside(menu, () => (openMenu.value = false))

function start(transfer: boolean) {
  asTransfer.value = transfer
  openForm.value = true
  openMenu.value = false
}
</script>

<template>
  <ul
    class="fixed right-8 bottom-16 flex flex-col-reverse items-end gap-4 print:hidden"
    ref="menu"
  >
    <li v-if="!openMenu">
      <UButton
        square
        class="rounded-full p-5 shadow-lg"
        :aria-label="$t('components.recordCreateButton.open')"
        @click="openMenu = true"
      >
        <UIcon class="text-lg" name="material-symbols:add-rounded"
      /></UButton>
    </li>
    <li v-if="openMenu">
      <UTooltip
        arrow
        :content="{ side: 'left' }"
        :ui="{ content: 'text-base rounded-md animate-none!' }"
        :open="true"
        :text="$t('general.createRecord')"
      >
        <UButton
          square
          class="rounded-full p-5 shadow-lg"
          @click="start(false)"
        >
          <UIcon
            class="text-lg"
            name="material-symbols:receipt-long-outline-rounded"
        /></UButton>
      </UTooltip>
    </li>
    <li v-if="openMenu">
      <UTooltip
        arrow
        :content="{ side: 'left' }"
        :ui="{ content: 'text-base rounded-md animate-none!' }"
        :open="true"
        :text="$t('general.createTransfer')"
      >
        <UButton
          square
          class="rounded-full p-5 shadow-lg"
          :disabled="props.accounts.length < 2"
          @click="start(true)"
        >
          <UIcon class="text-lg" name="material-symbols:sync-alt-rounded"
        /></UButton>
      </UTooltip>
    </li>
  </ul>

  <RecordFormModal
    v-model:open="openForm"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :record="null"
    :record-labels="[]"
    :create-transfer="asTransfer"
  />
</template>
