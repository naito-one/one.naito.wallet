<script setup lang="ts">
import { noOpenAutoFocus } from '~/utils'

defineProps<{
  /**
   * Classes of the element that opens it, such as its width in a flex row
   */
  class?: string
  /**
   * Title of the modal. The popover has none
   */
  title: string
  /**
   * Classes of the popover's content, such as its width
   */
  popoverClass?: string
  /**
   * Show the modal without its header, only as wide as its content
   */
  compact?: boolean
}>()

defineSlots<{
  /**
   * The button that opens it
   */
  default: () => unknown
  /**
   * The content. `wide` is false when it shows in the modal
   */
  body: (props: { wide: boolean }) => unknown
  footer?: () => unknown
}>()

const open = defineModel<boolean>('open', { default: false })

// on a small screen, a popover leaves little room for its content and moves when the keyboard opens. A touch screen gets the modal at any size
const wideScreen = useBreakpoint('md')
const touch = useTouch()
const popover = computed(() => wideScreen.value && !touch.value)

// we only switch between popover and modal while closed, so the picker never changes under the user's finger
const wide = ref(popover.value)
watchEffect(() => {
  if (!open.value) {
    wide.value = popover.value
  }
})

// the popover opens above the trigger when its content doesn't fit below. Shrinking content, such as a search matching nothing, would then move it below. So the popover never gets shorter while it's open
const body = useTemplateRef<HTMLElement>('body')
const tallest = ref(0)
useResizeObserver(body, () => {
  tallest.value = Math.max(tallest.value, body.value?.offsetHeight ?? 0)
})
watch(open, (value) => {
  if (!value) {
    tallest.value = 0
  }
})

// Back closes the modal, but not the popover
useModalHistory(
  computed({
    get: () => open.value && !wide.value,
    set: (value) => {
      open.value = value
    },
  }),
)
</script>

<template>
  <UPopover
    v-if="wide"
    v-model:open="open"
    :class="$props.class"
    :content="{
      align: 'start',
      collisionPadding: 8,
      ...noOpenAutoFocus,
    }"
  >
    <slot />
    <template #content>
      <!-- no taller than the room between the trigger and the edge of the screen, which the list inside shrinks to fit -->
      <div
        ref="body"
        class="flex max-h-(--reka-popover-content-available-height) flex-col gap-2 p-2"
        :class="popoverClass"
        :style="{
          minHeight: `min(${tallest}px, var(--reka-popover-content-available-height))`,
        }"
      >
        <slot name="body" :wide="true" />
        <slot name="footer" />
      </div>
    </template>
  </UPopover>

  <template v-else>
    <!-- the wrapper takes the given classes. Without any, `contents` keeps the trigger in the layout of its parent -->
    <div :class="$props.class ?? 'contents'" @click="open = true">
      <slot />
    </div>
    <UModal
      v-model:open="open"
      :title="title"
      :close="!compact"
      :content="noOpenAutoFocus"
      :ui="compact ? { header: 'sr-only', content: 'w-auto' } : undefined"
    >
      <template #body>
        <div class="flex flex-col gap-2">
          <slot name="body" :wide="false" />
        </div>
      </template>
      <template v-if="$slots.footer" #footer>
        <slot name="footer" />
      </template>
    </UModal>
  </template>
</template>
