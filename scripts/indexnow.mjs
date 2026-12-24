// Tells Bing and the other IndexNow search engines that every page in the sitemap of the frontend just generated may have changed. The deploy workflow runs it after each `prod` deploy. Google doesn't read IndexNow; Search Console covers it
import { readdir, readFile } from 'node:fs/promises'

const site = 'https://wallet.naito.one'
// The key file sits at the root, named after the key, where IndexNow looks for it by default
const [key] = (await readdir(new URL('../frontend/public/', import.meta.url)))
  .map((name) => name.match(/^([0-9a-f]{32})\.txt$/)?.[1])
  .filter(Boolean)

const sitemap = await readFile(
  new URL('../frontend/.output/public/sitemap.xml', import.meta.url),
  'utf8',
)
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => match[1],
)

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: new URL(site).host,
    key,
    urlList: urls,
  }),
})
console.log(`Sent ${urls.length} URLs, IndexNow answered ${response.status}`)
if (!response.ok) {
  console.log(await response.text())
  process.exit(1)
}
