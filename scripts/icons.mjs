// render the favicon ICO, the web app's manifest icons, the Apple touch icon and the Android and iOS apps' icons from the favicon SVG, and the link preview image from the wordmark SVG and screens of the app
// the logo is drawn in white, on the primary gradient for the app icons and the link preview, and on a dark background for the splash screens
// usage: node scripts/icons.mjs, from the repo root
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const source = 'frontend/public/favicon.svg'
const wordmarkSource = 'frontend/app/assets/wordmark.svg'
const webDir = 'frontend/public'
const androidDir = 'frontend/android/app/src/main/res'
const iosIcons = 'frontend/ios/App/App/Assets.xcassets/AppIcon.appiconset'
const iosSplash = 'frontend/ios/App/App/Assets.xcassets/Splash.imageset'
/**
 * Background of the splash screens
 */
const SPLASH_BACKGROUND = '#1d161e'
/**
 * Colours of the app icons' tile, from its top left corner to its bottom right. The colours of the `wallet-primary` utility in main.css: emerald-600, green-500 and teal-400
 */
const GRADIENT = ['#009966', '#00c950', '#00d5be']

/**
 * Longest side of the logo, as a share of the icon size
 */
const LOGO_SIZE = 0.56 // keeps the logo inside the maskable safe zone, a centred circle of 80% diameter
/**
 * Longest side of the logo on an Android adaptive icon's foreground, as a share of its size
 */
const ADAPTIVE_LOGO_SIZE = (LOGO_SIZE * 72) / 108 // Android shows only the middle 72dp of the 108dp layer, so the logo looks the same size as on the other icons
/**
 * Corner radius of the rounded tile, as a share of the icon size
 */
const TILE_RADIUS = 0.215
/**
 * Longest side of the logo on the iOS splash screen, as a share of the image size
 */
const SPLASH_LOGO_SIZE = 0.115 // iOS fills the screen's height with the square image, so the logo is about as large as on the Android splash screen

// the favicon picks its colour from the theme in its own <style>, so we drop it and draw everything in white
const svg = readFileSync(source, 'utf8')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/(<svg\b[^>]*>)/, '$1<style>*{fill:#fff}</style>')
const [vx, vy, vw, vh] = svg
  .match(/viewBox="([^"]+)"/)[1]
  .split(/[\s,]+/)
  .map(Number)

/**
 * Return the favicon SVG with the given viewBox, rendered at the given size in pixels
 */
function withViewBox(viewBox, size) {
  return Buffer.from(
    svg
      .replace(/(<svg\b[^>]*?)\s(?:viewBox|width|height)="[^"]*"/g, '$1')
      .replace(
        /<svg\b/,
        `<svg viewBox="${viewBox.join(' ')}" width="${size}" height="${size}"`,
      ),
  )
}

// measuring the drawing's bounding box in viewBox units, on a large render
const probeSize = 4096
const probeScale = Math.max(vw, vh) / probeSize
const probe = await sharp(
  withViewBox([vx, vy, Math.max(vw, vh), Math.max(vw, vh)], probeSize),
)
  .trim({ threshold: 0 })
  .toBuffer({ resolveWithObject: true })
const box = {
  x: vx - probe.info.trimOffsetLeft * probeScale,
  y: vy - probe.info.trimOffsetTop * probeScale,
  w: probe.info.width * probeScale,
  h: probe.info.height * probeScale,
}

/**
 * Return a square viewBox centred on the drawing, sized so the drawing's longest side takes `share` of the icon
 */
function logoViewBox(share) {
  const side = Math.max(box.w, box.h) / share
  return [
    box.x + box.w / 2 - side / 2,
    box.y + box.h / 2 - side / 2,
    side,
    side,
  ]
}

/**
 * Render one icon. The tile is a square, a rounded square or a circle
 */
async function render(file, size, shape) {
  const radius = { square: 0, rounded: TILE_RADIUS * size, circle: size / 2 }[
    shape
  ]
  const background = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><linearGradient id="tile" x2="1" y2="1">${GRADIENT.map((color, i) => `<stop offset="${i / (GRADIENT.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient></defs><rect width="${size}" height="${size}" rx="${radius}" fill="url(#tile)"/></svg>`,
  )
  const image = sharp(background).composite([
    { input: withViewBox(logoViewBox(LOGO_SIZE), size) },
  ])
  // a square tile covers every pixel, and the App Store refuses an icon with an alpha channel
  if (shape === 'square') {
    image.removeAlpha()
  }
  await image.png({ compressionLevel: 9 }).toFile(file)
}

await render(join(webDir, 'android-chrome-192x192.png'), 192, 'rounded')
await render(join(webDir, 'android-chrome-512x512.png'), 512, 'rounded')
// the platform crops maskable and Apple icons to its own shape
await render(join(webDir, 'android-chrome-maskable-512x512.png'), 512, 'square')
await render(join(webDir, 'apple-touch-icon.png'), 180, 'square')
await render(join(iosIcons, 'AppIcon-512@2x.png'), 1024, 'square')

// browsers without SVG favicons, such as Firefox for Android, show the ICO on their own background, so the logo stays white on transparent
const icoSizes = [16, 32, 48]
const icoImages = await Promise.all(
  icoSizes.map((size) =>
    sharp(withViewBox(logoViewBox(0.9), size))
      .png({ compressionLevel: 9 })
      .toBuffer(),
  ),
)
const icoHeader = Buffer.alloc(6 + 16 * icoSizes.length)
icoHeader.writeUInt16LE(1, 2) // type: icon
icoHeader.writeUInt16LE(icoSizes.length, 4)
let icoOffset = icoHeader.length
icoSizes.forEach((size, i) => {
  const entry = 6 + 16 * i
  icoHeader.writeUInt8(size, entry)
  icoHeader.writeUInt8(size, entry + 1)
  icoHeader.writeUInt16LE(1, entry + 4) // colour planes
  icoHeader.writeUInt16LE(32, entry + 6) // bits per pixel
  icoHeader.writeUInt32LE(icoImages[i].length, entry + 8)
  icoHeader.writeUInt32LE(icoOffset, entry + 12)
  icoOffset += icoImages[i].length
})
writeFileSync(
  join(webDir, 'favicon.ico'),
  Buffer.concat([icoHeader, ...icoImages]),
)

// the iOS launch screen lists the same image three times, once per scale
const splashSize = 2732
const splash = await sharp({
  create: {
    width: splashSize,
    height: splashSize,
    channels: 3,
    background: SPLASH_BACKGROUND,
  },
})
  .composite([
    { input: withViewBox(logoViewBox(SPLASH_LOGO_SIZE), splashSize) },
  ])
  .png({ compressionLevel: 9 })
  .toBuffer()
for (const suffix of ['', '-1', '-2']) {
  writeFileSync(join(iosSplash, `splash-2732x2732${suffix}.png`), splash)
}

// Android 7 shows ic_launcher or ic_launcher_round, scaled from 48dp
for (const [density, scale] of Object.entries({
  mdpi: 1,
  hdpi: 1.5,
  xhdpi: 2,
  xxhdpi: 3,
  xxxhdpi: 4,
})) {
  const dir = join(androidDir, `mipmap-${density}`)
  await render(join(dir, 'ic_launcher.png'), 48 * scale, 'rounded')
  await render(join(dir, 'ic_launcher_round.png'), 48 * scale, 'circle')
}

// Android 8 and later build an adaptive icon from this foreground and the gradient below. the splash screen shows the foreground too, larger, so it is a vector to stay sharp
const [fx, fy, fside] = logoViewBox(ADAPTIVE_LOGO_SIZE).map(
  (n) => +n.toFixed(3),
)
writeFileSync(
  join(androidDir, 'drawable/ic_launcher_foreground.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="${fside}"
    android:viewportHeight="${fside}">
    <group android:translateX="${-fx}" android:translateY="${-fy}">
        <path android:fillColor="#FFFFFF" android:pathData="${svg.match(/<path\b[^>]*\sd="([^"]+)"/)[1]}"/>
    </group>
</vector>
`,
)
// the gradient spans the middle 72dp of the 108dp layer, which Android shows, so it looks like the other icons
writeFileSync(
  join(androidDir, 'drawable/ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:pathData="M0,0h108v108h-108z">
        <aapt:attr name="android:fillColor">
            <gradient android:type="linear" android:startX="18" android:startY="18" android:endX="90" android:endY="90">
${GRADIENT.map((color, i) => `                <item android:offset="${i / (GRADIENT.length - 1)}" android:color="${color}"/>`).join('\n')}
            </gradient>
        </aapt:attr>
    </path>
</vector>
`,
)
writeFileSync(
  join(androidDir, 'values/splash_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="splash_background">${SPLASH_BACKGROUND}</color>\n</resources>\n`,
)

// the link preview shows the wordmark over three screens of the app in dark mode, fanned out on the primary gradient
// link previews often crop the image to a square around its centre. That square still holds the wordmark and the middle screen
const card = { width: 1200, height: 630 }
/**
 * Width of the wordmark, in pixels
 */
const CARD_WORDMARK_WIDTH = 440
/**
 * Screens of the app shown on the card. `x` is the offset from the card's centre, `y` the top edge and `width` the size, in pixels. `angle` is in degrees
 */
const CARD_SCREENS = [
  { file: 'charts', x: -270, y: 235, width: 260, angle: -9 },
  { file: 'planned', x: 270, y: 235, width: 260, angle: 9 },
  { file: 'home', x: 0, y: 175, width: 300, angle: 0 }, // last, so it is drawn on top
]
/**
 * Side of the Swiss flag, in pixels
 */
const CARD_FLAG_SIZE = 32
/**
 * Top edge of the wordmark, in pixels
 */
const CARD_WORDMARK_TOP = 56
const wordmarkSvg = readFileSync(wordmarkSource, 'utf8')
const wordmarkPath = wordmarkSvg.match(/<path\b[^>]*\sd="([^"]+)"/)[1]
const [wordmarkX, wordmarkY, wordmarkW, wordmarkH] = wordmarkSvg
  .match(/viewBox="([^"]+)"/)[1]
  .split(/[\s,]+/)
  .map(Number)
const wordmarkHeight = (CARD_WORDMARK_WIDTH * wordmarkH) / wordmarkW
// the flag follows the wordmark, inside the centred square. A square crop keeps that square
const flagX = (card.width + CARD_WORDMARK_WIDTH) / 2 + 24
const flagY = CARD_WORDMARK_TOP + (wordmarkHeight - CARD_FLAG_SIZE) / 2
const screens = await Promise.all(
  CARD_SCREENS.map(async ({ file, x, y, width, angle }) => {
    const image = readFileSync(join('scripts/og-card', `${file}.png`))
    const { width: w, height: h } = await sharp(image).metadata()
    const height = (width * h) / w
    const left = card.width / 2 + x - width / 2
    const radius = width * 0.12
    return `<g transform="rotate(${angle} ${left + width / 2} ${y + height / 2})" filter="url(#shadow)"><clipPath id="${file}"><rect x="${left}" y="${y}" width="${width}" height="${height}" rx="${radius}"/></clipPath><image href="data:image/png;base64,${image.toString('base64')}" x="${left}" y="${y}" width="${width}" height="${height}" clip-path="url(#${file})"/></g>`
  }),
)
await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${card.width}" height="${card.height}"><defs><linearGradient id="tile" x2="1" y2="1">${GRADIENT.map((color, i) => `<stop offset="${i / (GRADIENT.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient><filter id="shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dy="15" stdDeviation="35" flood-color="#000" flood-opacity="0.45"/></filter></defs><rect width="${card.width}" height="${card.height}" fill="url(#tile)"/><svg x="${(card.width - CARD_WORDMARK_WIDTH) / 2}" y="${CARD_WORDMARK_TOP}" width="${CARD_WORDMARK_WIDTH}" height="${wordmarkHeight}" viewBox="${wordmarkX} ${wordmarkY} ${wordmarkW} ${wordmarkH}" fill="#fff"><path d="${wordmarkPath}"/></svg>${screens.join('')}<svg x="${flagX}" y="${flagY}" width="${CARD_FLAG_SIZE}" height="${CARD_FLAG_SIZE}" viewBox="0 0 32 32"><rect width="32" height="32" rx="4" fill="#da291c"/><path d="M13 6h6v7h7v6h-7v7h-6v-7h-7v-6h7z" fill="#fff"/></svg></svg>`,
  ),
)
  .removeAlpha()
  .png({ compressionLevel: 9 })
  .toFile(join(webDir, 'og-card.png'))
