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
  <main
    class="flex w-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
  >
    <slot />
  </main>
</template>
