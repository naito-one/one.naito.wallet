<script setup lang="ts">
export interface Notice {
  title: string
  icon: string
  /**
   * Classes of the icon, such as its colour
   */
  class: string
}

const open = defineModel<boolean>('open', { required: true })

const props = withDefaults(
  defineProps<{
    notice: Notice
    dismissible: boolean
    /**
     * False to leave focus and clicks to another modal opened over this one
     */
    modal?: boolean
  }>(),
  { modal: true },
)

// when the payment provider sends the user back, we are open on mount. Then we cover the page from the first frame, without a fade-in
const fadeIn = !open.value

function dismiss() {
  if (props.dismissible) {
    open.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    fullscreen
    :transition="false"
    :ui="{
      content: [
        'data-[state=closed]:animate-[fade-out_200ms_var(--ease-out)]',
        fadeIn && 'data-[state=open]:animate-[fade-in_200ms_var(--ease-out)]',
      ],
    }"
    :dismissible="dismissible"
    :modal="modal"
    :content="
      modal ? {} : { onOpenAutoFocus: (event) => event.preventDefault() }
    "
    :close="false"
    :title="notice.title"
  >
    <template #content>
      <div
        class="flex h-full flex-col items-center overflow-y-auto p-7"
        @click="dismiss"
      >
        <Transition
          mode="out-in"
          enter-active-class="transition-opacity duration-300"
          leave-active-class="transition-opacity duration-300"
          enter-from-class="opacity-0"
          leave-to-class="opacity-0"
        >
          <!-- `my-auto` rather than centring the column, so content taller than the screen scrolls from its top -->
          <div
            :key="notice.icon"
            class="my-auto flex flex-col items-center gap-6 text-center"
          >
            <UIcon :name="notice.icon" class="size-32" :class="notice.class" />
            <p class="text-xl">{{ notice.title }}</p>
            <slot />
          </div>
        </Transition>
      </div>
    </template>
  </UModal>
</template>
