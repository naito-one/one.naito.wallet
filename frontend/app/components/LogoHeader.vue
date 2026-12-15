<script setup lang="ts">
import wordmark from '~/assets/wordmark.svg?raw'
</script>

<template>
  <header class="mt-10 mb-8 flex flex-col items-center">
    <h1>
      <!-- "naito wallet" in the Bokor font, drawn as a path so the logo never waits for a font file -->
      <span
        role="img"
        :aria-label="$t('nuxtSiteConfig.name')"
        class="my-2 block h-14 [&>svg]:h-full"
        v-html="wordmark"
      />
    </h1>
    <h2 class="text-muted mt-2 text-center text-lg">
      {{ $t('nuxtSiteConfig.description') }}
    </h2>
  </header>
</template>
