<script setup lang="ts">
// a `UInputNumber` whose + and − buttons neither open the keyboard nor step while the finger scrolls over them
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    min?: number
    max?: number
    step?: number
  }>(),
  { step: 1 },
)

const value = defineModel<number | null | undefined>({ required: true })

/**
 * True when the last press on a button came from a finger or a pen
 */
let touched = false

// the field steps as soon as a button is pressed, before it can tell a tap from a scroll
// we stop a finger's press before it reaches the field, and step on the click instead. The browser sends no click when the finger scrolls
function press(event: PointerEvent) {
  touched = event.pointerType !== 'mouse' && button(event) !== null
  if (touched) {
    event.stopPropagation()
  }
}

function tap(event: MouseEvent) {
  const slot = button(event)?.dataset.slot
  if (!touched || !slot) {
    return
  }
  const next =
    (value.value ?? props.min ?? 0) +
    (slot === 'increment' ? props.step : -props.step)
  value.value = Math.min(
    Math.max(next, props.min ?? -Infinity),
    props.max ?? Infinity,
  )
}

function button(event: Event) {
  return (event.target as Element).closest<HTMLElement>(
    '[data-slot=increment], [data-slot=decrement]',
  )
}
</script>

<template>
  <div class="contents" @pointerdown.capture="press" @click="tap">
    <UInputNumber
      v-bind="$attrs"
      v-model="value"
      :min="min"
      :max="max"
      :step="step"
      :focus-on-change="false"
    />
  </div>
</template>
