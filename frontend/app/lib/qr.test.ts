import { Resvg } from '@resvg/resvg-js'
import { createMemoryHistory, createRouter } from 'vue-router'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { beforeAll, describe, expect, it } from 'vitest'
import { prepareZXingModule } from 'zxing-wasm/reader'
import {
  createGreeting,
  decodeGreeting,
  encodeGreeting,
  GREETING_NICKNAME_MAX_LENGTH,
} from './crypto/greeting'
import { decodeQr, greetingFragment, qrSvg } from './qr'

const USER_ID = '3f2b7c1e-9a4d-4c2f-8b1a-5e6d7c8f9a0b'
const PK_S = new Uint8Array(32).fill(7)
const ORIGIN = 'https://wallet.naito.one'

/**
 * How wide the rendered QR code is in the test, in pixels. A phone screen shows it at about this size, and the decoder needs several pixels per module
 */
const RENDER_WIDTH = 600

beforeAll(() => {
  // the app points the decoder at a URL Vite serves, which node can't fetch, so the test hands it the file instead. the overrides of the last call before the first decode are the ones used
  prepareZXingModule({
    overrides: {
      wasmBinary: Uint8Array.from(
        readFileSync(
          createRequire(import.meta.url).resolve(
            'zxing-wasm/reader/zxing_reader.wasm',
          ),
        ),
      ).buffer,
    },
  })
})

function link(nickname: string): string {
  return `${ORIGIN}/greeting#${encodeGreeting(createGreeting(USER_ID, PK_S, nickname))}`
}

/**
 * The pixels of an SVG, as the `ImageData` a camera frame arrives as
 */
function rasterise(svg: string): ImageData {
  const rendered = new Resvg(svg, {
    fitTo: { mode: 'width', value: RENDER_WIDTH },
  }).render()
  return {
    data: new Uint8ClampedArray(rendered.pixels),
    width: rendered.width,
    height: rendered.height,
    colorSpace: 'srgb',
  }
}

describe('qrSvg', () => {
  it('renders a greeting link as a QR code that decodes back to the same link', async () => {
    const greeting = link('Gandalf')
    expect(await decodeQr(rasterise(qrSvg(greeting)))).toBe(greeting)
  })

  it('renders a greeting link whose nickname is as long as the form allows', async () => {
    const greeting = link('ä'.repeat(GREETING_NICKNAME_MAX_LENGTH))
    expect(await decodeQr(rasterise(qrSvg(greeting)))).toBe(greeting)
  })
})

describe('decodeQr', () => {
  it('finds nothing in an image holding no QR code', async () => {
    const blank =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="white"/></svg>'
    expect(await decodeQr(rasterise(blank))).toBeNull()
  })

  it('finds nothing in a file that is not an image it can read', async () => {
    const file = new Blob([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])])
    expect(await decodeQr(file, true)).toBeNull()
  })
})

describe('greetingFragment', () => {
  it('takes the fragment of a scanned greeting link', () => {
    const greeting = link('Gandalf')
    expect(greetingFragment(greeting)).toBe(greeting.split('#')[1])
  })

  it('takes a greeting link from another installation of the app', () => {
    const greeting = link('Gandalf')
    const elsewhere = greeting.replace(ORIGIN, 'https://wallet.example.test')
    expect(greetingFragment(elsewhere)).toBe(greeting.split('#')[1])
  })

  it('takes a fragment scanned on its own, with or without its hash', () => {
    const fragment = link('Gandalf').split('#')[1]!
    expect(greetingFragment(fragment)).toBe(fragment)
    expect(greetingFragment(`#${fragment}`)).toBe(fragment)
  })

  it('refuses a link whose fragment is not a greeting', () => {
    expect(greetingFragment(`${ORIGIN}/greeting#u=only-a-user-id`)).toBeNull()
    expect(greetingFragment(`${ORIGIN}/wallets`)).toBeNull()
  })

  it('refuses anything else a QR code can carry', () => {
    expect(greetingFragment('')).toBeNull()
    expect(greetingFragment('WIFI:S=home;T=WPA;P=secret;;')).toBeNull()
    expect(greetingFragment('Gandalf')).toBeNull()
  })
})

describe('the route a scanned greeting navigates to', () => {
  // a nickname with `+`, `/` and `=` in it, which `encodeGreeting` percent-escapes and a route given as one string would unescape back into separators
  const greeting = createGreeting(USER_ID, PK_S, 'Gandalf +/= the Grey')

  it('carries the fragment to the greeting page unchanged', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/greeting', component: {} }],
    })
    const fragment = greetingFragment(
      `${ORIGIN}/greeting#${encodeGreeting(greeting)}`,
    )!

    const resolved = router.resolve({ path: '/greeting', hash: `#${fragment}` })

    expect(decodeGreeting(resolved.hash)).toStrictEqual(greeting)
  })
})
