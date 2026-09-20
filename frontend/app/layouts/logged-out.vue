<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()

useHead({
  // use translated page name in title, using the common pattern "pages.pageName.pageName"
  titleTemplate: (titleChunk) => {
    return titleChunk
      ? `${$t(`pages.${route.name?.toString()}.${route.name?.toString()}`)} | ${t('nuxtSiteConfig.name')}`
      : t('nuxtSiteConfig.name')
  },
})
</script>
<template>
  <main class="flex">
    <slot />
  </main>
</template>
