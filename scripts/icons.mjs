// render the web app manifest icons and the Apple touch icon from a favicon SVG
// the logo is drawn in white on a dark tile
// usage: node scripts/icons.mjs <favicon.svg> <output dir> [tile colour, default #1d161e]
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const [source, outDir, tile = '#1d161e'] = process.argv.slice(2)
if (!source || !outDir) {
  console.error(
    'Usage: node scripts/icons.mjs <favicon.svg> <output dir> [tile colour]',
  )
  process.exit(1)
}

/**
 * Longest side of the logo, as a share of the icon size
 */
const LOGO_SIZE = 0.56 // keeps the logo inside the maskable safe zone, a centred circle of 80% diameter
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

// a square viewBox centred on the drawing, sized so the drawing's longest side takes LOGO_SIZE of the icon
const side = Math.max(box.w, box.h) / LOGO_SIZE
const logoViewBox = [
  box.x + box.w / 2 - side / 2,
  box.y + box.h / 2 - side / 2,
  side,
  side,
]

/**
 * Render one icon to the output dir. A rounded icon gets a tile with rounded corners, the others fill the whole square
 */
async function render(file, size, rounded) {
  const radius = rounded ? TILE_RADIUS * size : 0
  const background = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${tile}"/></svg>`,
  )
  await sharp(background)
    .composite([{ input: withViewBox(logoViewBox, size) }])
    .png({ compressionLevel: 9 })
    .toFile(join(outDir, file))
}

await render('android-chrome-192x192.png', 192, true)
await render('android-chrome-512x512.png', 512, true)
// the platform crops maskable and Apple icons to its own shape
await render('android-chrome-maskable-512x512.png', 512, false)
await render('apple-touch-icon.png', 180, false)
