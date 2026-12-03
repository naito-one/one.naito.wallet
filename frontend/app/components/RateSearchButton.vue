<script setup lang="ts">
const { from, to } = defineProps<{ from: string; to: string }>()

// DuckDuckGo answers this query with the current rate above its results
const url = computed(
  () => `https://duckduckgo.com/?q=${encodeURIComponent(`1 ${from} in ${to}`)}`,
)
</script>

<template>
  <IconButton
    :label="$t('components.rateSearchButton.label', { from, to })"
    :to="url"
    target="_blank"
    rel="noreferrer"
    external
    color="neutral"
    variant="subtle"
    icon="material-symbols:currency-exchange-rounded"
  />
</template>
