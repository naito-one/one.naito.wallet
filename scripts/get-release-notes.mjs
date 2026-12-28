#!/usr/bin/env node
// write the GitHub Release notes of a version released today: its section of CHANGELOG.md, then the date its source code becomes Apache 2.0
// usage: node scripts/get-release-notes.mjs <version> <output-file>

import { readFileSync, writeFileSync } from 'node:fs'

const [, , version, outputFile] = process.argv

if (!version || !outputFile) {
  console.error('Usage: get-release-notes.mjs <version> <output-file>')
  process.exit(1)
}

const changelog = readFileSync(
  new URL('../CHANGELOG.md', import.meta.url),
  'utf8',
)
const lines = changelog.split('\n')

const headingRe = new RegExp(`^##\\s+\\[${version.replace(/\./g, '\\.')}\\]`)
const startIndex = lines.findIndex((line) => headingRe.test(line))

if (startIndex === -1) {
  console.error(
    `No CHANGELOG.md entry found for version ${version} — add one under "## [${version}] - YYYY-MM-DD" before releasing.`,
  )
  process.exit(1)
}

let endIndex = lines.findIndex(
  (line, i) => i > startIndex && line.startsWith('## '),
)
if (endIndex === -1) endIndex = lines.length

const body = lines
  .slice(startIndex + 1, endIndex)
  .join('\n')
  .trim()

if (!body) {
  console.error(
    `CHANGELOG.md's "## [${version}]" section is empty — add at least one entry before releasing.`,
  )
  process.exit(1)
}

// LICENSE.md grants Apache 2.0 on the second anniversary of the release
const apacheDate = new Date()
apacheDate.setUTCFullYear(apacheDate.getUTCFullYear() + 2)
const formattedDate = apacheDate.toLocaleDateString('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
})
const licenseUrl = `https://github.com/naito-one/one.naito.wallet/blob/v${version}/LICENSE.md`

writeFileSync(
  outputFile,
  `${body}

---

The source code of this release [becomes Apache 2.0](${licenseUrl}) on ${formattedDate}.
`,
)
