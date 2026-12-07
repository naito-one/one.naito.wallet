<script setup lang="ts">
import { openPicker } from '~/utils'
</script>

<!--
  A `UInput` for a date or a date and time, given as `type`. Chromium's date field is taller than the other fields, and the Android WebView leaves its calendar icon blank, so ours replaces it. Firefox keeps its own icon
-->
<template>
  <UInput
    trailing-icon="material-symbols:calendar-today-outline-rounded"
    :ui="{
      base: 'h-9 supports-[-moz-appearance:none]:pe-2.5 [&::-webkit-calendar-picker-indicator]:hidden',
      trailing: 'pointer-events-none supports-[-moz-appearance:none]:hidden',
    }"
    @click="openPicker"
  />
</template>
