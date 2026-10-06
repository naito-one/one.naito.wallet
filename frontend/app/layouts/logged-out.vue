<script setup lang="ts">
const { t, localeProperties } = useI18n()
const route = useRoute()

useHead({
  // use translated page name in title, using the common pattern "pages.pageName.pageName"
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
  <main class="flex w-full">
    <slot />
  </main>
</template>
