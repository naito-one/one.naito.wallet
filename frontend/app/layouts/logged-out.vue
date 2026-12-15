<script setup lang="ts">
const { t, localeProperties } = useI18n()
const route = useRoute()

useHead({
  // the title is the translated page name, at key "pages.<page>.<page>"
  titleTemplate: (titleChunk) => {
    return titleChunk
      ? `${$t(`pages.${route.name?.toString()}.${route.name?.toString()}`)} | ${t('nuxtSiteConfig.name')}`
      : t('nuxtSiteConfig.name')
  },
  htmlAttrs: {
    dir: () => localeProperties.value.dir || 'ltr',
  },
})
</script>
<template>
  <main class="flex w-full pt-(--safe-top) pb-(--safe-bottom)">
    <div class="fixed top-(--safe-top) left-0 z-20 p-6">
      <ClientOnly><NavFeedback /></ClientOnly>
    </div>
    <slot />
  </main>
</template>
