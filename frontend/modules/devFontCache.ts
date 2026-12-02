import { addVitePlugin, defineNuxtModule } from 'nuxt/kit'

// Vite's dev server sends the font files with `Cache-Control: no-cache`. In dev, the page first gets main.css inlined by the server, then Vite injects main.css again. The browser then revalidates every font before drawing text with it, and shows the fallback font meanwhile
// a font's path holds its package version, so the browser can keep the font for good. Vite keeps a header that is already set
export default defineNuxtModule({
  meta: { name: 'devFontCache' },
  setup() {
    addVitePlugin({
      name: 'dev-font-cache',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (/\.woff2?$/.test(req.url ?? '')) {
            res.setHeader('Cache-Control', 'max-age=31536000, immutable')
          }
          next()
        })
      },
    })
  },
})
