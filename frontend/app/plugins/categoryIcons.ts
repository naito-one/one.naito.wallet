import { setCustomIconsLoader } from '@iconify/vue'
import { iconPrefixes, loadCategoryIcons } from '~/lib/categoryIcons'

// we serve every icon of these collections from our own chunks. Icons in `icon.clientBundle` are already loaded and never reach the loader
export default defineNuxtPlugin(() => {
  for (const prefix of iconPrefixes) {
    setCustomIconsLoader(loadCategoryIcons, prefix)
  }
})
