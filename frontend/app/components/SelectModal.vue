<script
  setup
  lang="ts"
  generic="Value extends string | number | null | undefined"
>
// the options of a select as a list in a modal, like a native select on a touch screen
import type { SelectItem } from '@nuxt/ui'
import { noOpenAutoFocus } from '~/utils'

const props = defineProps<{
  items: SelectItem[]
  /**
   * Accessible name of the list. It isn't shown
   */
  title: string
}>()

const value = defineModel<Value>({ required: true })
const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const rows = computed(() =>
  props.items.map((item) =>
    typeof item === 'object' && item !== null
      ? item
      : { value: item, label: String(item) },
  ),
)

const content = {
  ...noOpenAutoFocus,
  // a select's trigger takes no focus on touch. Focus would go back to the field focused before it, which scrolls to that field and opens the keyboard
  onCloseAutoFocus: (event: Event) => event.preventDefault(),
}

// a touch select opens when the finger lifts, so the click that follows lands on the option under it. We only take a click whose press started in the list, or one from the keyboard
let pressed = false
watch(open, () => {
  pressed = false
})

function press() {
  pressed = true
}

function choose(event: MouseEvent, next: unknown) {
  if (!pressed && event.detail !== 0) {
    return
  }
  value.value = next as Value
  open.value = false
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :close="false"
    :content="content"
    :ui="{ header: 'sr-only', body: 'p-2 sm:p-2' }"
  >
    <template #body>
      <ul class="flex flex-col gap-1" @pointerdown="press">
        <li v-for="(row, index) of rows" :key="index">
          <p
            v-if="row.type === 'label'"
            class="text-muted px-3 pt-3 pb-1 text-sm font-medium"
          >
            {{ row.label }}
          </p>
          <USeparator v-else-if="row.type === 'separator'" class="my-1" />
          <button
            v-else
            type="button"
            :disabled="row.disabled"
            class="hover:bg-elevated flex w-full cursor-pointer items-center gap-2 rounded-md p-3 text-start disabled:cursor-not-allowed disabled:opacity-50"
            :class="{ 'bg-elevated font-medium': row.value === value }"
            @click="choose($event, row.value)"
          >
            <UIcon v-if="row.icon" :name="row.icon" class="size-5 shrink-0" />
            <span class="grow">
              {{ row.label }}
              <span
                v-if="row.description"
                class="text-muted block text-sm font-normal"
              >
                {{ row.description }}
              </span>
            </span>
            <UIcon
              v-if="row.value === value"
              name="material-symbols:check-rounded"
              class="size-5 shrink-0"
            />
          </button>
        </li>
      </ul>
    </template>
  </UModal>
</template>
