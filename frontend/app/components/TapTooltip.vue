<script setup lang="ts">
// a `UTooltip` for an element with no click action of its own, such as a badge or a disabled button. A tap opens it, where tooltips don't open by themselves
// attributes go to `UTooltip`, its props included. `UTooltip` passes the other attributes to the element it wraps
defineOptions({ inheritAttrs: false })

const touch = useTouch()
const open = ref(false)

function tap(event: MouseEvent) {
  // a tap on an enabled control runs that control's action instead
  if (
    touch.value &&
    !(event.target as Element).closest('button:enabled, a[href]')
  ) {
    open.value = true
  }
}
</script>

<template>
  <UTooltip
    v-bind="$attrs"
    v-model:open="open"
    :disable-closing-trigger="touch"
    @click="tap"
  >
    <slot />
  </UTooltip>
</template>
