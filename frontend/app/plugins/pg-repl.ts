export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.config.compilerOptions.isCustomElement = (tag) => {
    return tag.startsWith("pglite-");
  };
});
