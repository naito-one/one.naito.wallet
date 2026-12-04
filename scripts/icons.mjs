// render the web app's manifest icons, the Apple touch icon and the Android app's icons from the favicon SVG
// the logo is drawn in white on a dark tile
// usage: node scripts/icons.mjs, from the repo root
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const source = 'frontend/public/favicon.svg'
const webDir = 'frontend/public'
const androidDir = 'frontend/android/app/src/main/res'
const tile = '#1d161e'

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
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${tile}"/></svg>`,
  )
  await sharp(background)
    .composite([{ input: withViewBox(logoViewBox(LOGO_SIZE), size) }])
    .png({ compressionLevel: 9 })
    .toFile(file)
}

await render(join(webDir, 'android-chrome-192x192.png'), 192, 'rounded')
await render(join(webDir, 'android-chrome-512x512.png'), 512, 'rounded')
// the platform crops maskable and Apple icons to its own shape
await render(join(webDir, 'android-chrome-maskable-512x512.png'), 512, 'square')
await render(join(webDir, 'apple-touch-icon.png'), 180, 'square')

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

// Android 8 and later build an adaptive icon from this foreground and the background colour below. the splash screen shows the foreground too, larger, so it is a vector to stay sharp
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
writeFileSync(
  join(androidDir, 'values/ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${tile}</color>\n</resources>\n`,
)
