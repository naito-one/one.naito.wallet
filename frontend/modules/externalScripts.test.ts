import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { externalizeScripts } from './externalScripts'

const COLOR_MODE = 'document.documentElement.classList.add("dark")'
const CONFIG = 'window.__NUXT__={};window.__NUXT__.config={public:{}}'
const PAYLOAD = '[{"serverRendered":1},false]'

let publicDir: string

beforeEach(async () => {
  publicDir = await mkdtemp(join(tmpdir(), 'external-scripts-'))
  await mkdir(join(publicDir, '_nuxt'))
})

afterEach(() => rm(publicDir, { recursive: true }))

async function page(path: string, html: string) {
  await mkdir(join(publicDir, path, '..'), { recursive: true })
  await writeFile(join(publicDir, path), html)
}

const read = (path: string) => readFile(join(publicDir, path), 'utf8')

/**
 * Get the scripts of a page in document order. Each one has its attributes, and either the content of its `src` file or its inline content
 */
async function scripts(path: string) {
  const html = await read(path)
  return Promise.all(
    [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map(
      async ([, attributes, inline]) => {
        const src = attributes!.match(/src="([^"]+)"/)?.[1]
        return src
          ? { attributes, file: await read(src) }
          : { attributes, inline }
      },
    ),
  )
}

describe('externalizeScripts', () => {
  it('moves each inline script into a file, loaded from where the script was', async () => {
    await page(
      'login/index.html',
      `<html><head><script>${COLOR_MODE}</script><script type="module" src="/_nuxt/entry.js"></script></head>` +
        `<body><div id="__nuxt"></div><script>${CONFIG}</script></body></html>`,
    )
    await writeFile(join(publicDir, '_nuxt/entry.js'), 'entry()')

    await externalizeScripts(publicDir, '/_nuxt/')

    expect(await scripts('login/index.html')).toEqual([
      {
        attributes: expect.stringMatching(/^ src="\/_nuxt\/[^"]+"$/),
        file: COLOR_MODE,
      },
      { attributes: ' type="module" src="/_nuxt/entry.js"', file: 'entry()' },
      {
        attributes: expect.stringMatching(/^ src="\/_nuxt\/[^"]+"$/),
        file: CONFIG,
      },
    ])
  })

  it('gives the same script the same file on every page', async () => {
    await page('index.html', `<script>${CONFIG}</script>`)
    await page('200.html', `<script>${CONFIG}</script>`)

    await externalizeScripts(publicDir, '/_nuxt/')

    expect(await read('200.html')).toBe(await read('index.html'))
  })

  it('leaves data blocks inline, since the browser never runs them', async () => {
    const html =
      `<script type="application/json" id="__NUXT_DATA__">${PAYLOAD}</script>` +
      `<script type="application/ld+json">{"@type":"WebSite"}</script>`
    await page('index.html', html)

    await externalizeScripts(publicDir, '/_nuxt/')

    expect(await read('index.html')).toBe(html)
  })

  it('moves a script with a data-type attribute, since the browser reads only type', async () => {
    await page(
      'index.html',
      `<script data-type="application/json">${CONFIG}</script>`,
    )

    await externalizeScripts(publicDir, '/_nuxt/')

    expect(await scripts('index.html')).toEqual([
      {
        attributes: expect.stringMatching(
          /^ data-type="application\/json" src="\/_nuxt\/[^"]+"$/,
        ),
        file: CONFIG,
      },
    ])
  })

  it.each(['type="importmap"', "type='importmap'", 'type=importmap'])(
    'refuses an inline import map written as %s, since no file can replace it',
    async (type) => {
      await page(
        '404.html',
        `<script ${type}>{"imports":{"#entry":"/_nuxt/entry.js"}}</script>`,
      )

      await expect(externalizeScripts(publicDir, '/_nuxt/')).rejects.toThrow(
        '404.html',
      )
    },
  )
})
