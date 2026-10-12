import { api } from 'encore.dev/api'

// Nuxt's built assets. a missing hashed file is not a client-side route, so we answer 404 instead of the app's HTML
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
  // every wallet page is a client-side route with no file on disk, so the app's shell answers for it
  // with a 404, Chrome would keep the page out of the back/forward cache, and crawlers would drop it
  notFound: './dist/200.html',
  notFoundStatus: 200,
})
