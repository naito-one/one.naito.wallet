<script setup lang="ts">
const input = useTemplateRef('input')

function openPicker() {
  try {
    input.value?.inputRef?.showPicker()
  } catch {
    // a browser without showPicker still lets the user type the date
  }
}
</script>

<!--
  A `UInput` for a date or a date and time, given as `type`. Chromium's date field is taller than the other fields. The Android WebView leaves its calendar icon blank, so we show our own icon, and clicking it opens the picker. Clicking the field itself is left to the browser, so the user can still type the date. Firefox keeps its own icon
-->
<template>
  <UInput
    ref="input"
    :ui="{
      base: 'h-9 supports-[-moz-appearance:none]:pe-2.5 [&::-webkit-calendar-picker-indicator]:hidden',
      trailing: 'supports-[-moz-appearance:none]:hidden',
    }"
  >
    <template #trailing>
      <UIcon
        name="material-symbols:calendar-today-outline-rounded"
        class="text-dimmed size-5 shrink-0"
        @click="openPicker"
      />
    </template>
  </UInput>
</template>
