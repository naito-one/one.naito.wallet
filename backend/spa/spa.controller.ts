import { api } from 'encore.dev/api'

// the app's own assets, under the path Nuxt builds them into. a hashed file that isn't here is missing rather than a route, so it is answered as such instead of being handed the app's HTML
export const assets = api.static({
  expose: true,
  path: '/_nuxt/!path',
  dir: './dist/_nuxt',
  notFound: './dist/404.html',
})

// fallback route serving the generated frontend from ./dist under the root path
export const spa = api.static({
  expose: true,
  path: '/!path',
  dir: './dist',
  // every wallet page is a client-side route and no file on disk, so the app's shell answers for it. serving that with a 404 marks the page an error to everything outside the app: Chrome refuses to keep a non-2xx page in the back/forward cache, and a crawler drops it
  notFound: './dist/200.html',
  notFoundStatus: 200,
})
