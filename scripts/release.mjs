#!/usr/bin/env node
// cut a release on `dev`: name the new version in the changelog and the root package.json, write the release fixture again, and commit these three files alone
// usage: pnpm release <version>

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const version = process.argv[2]

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

/**
 * Returns true if version a comes after version b, both written as X.Y.Z
 */
function isAfter(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  const first = x.findIndex((part, i) => part !== y[i])
  return first !== -1 && x[first] > y[first]
}

if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
  fail('Usage: pnpm release <version>, such as pnpm release 1.3.0')
}
if (git('branch', '--show-current') !== 'dev') {
  fail('A release is cut on dev.')
}
// untracked files can't end up in the commit, so they may stay
if (git('status', '--porcelain', '--untracked-files=no') !== '') {
  fail(
    'Commit or stash every change first: a release commit holds nothing else.',
  )
}

const packageUrl = new URL('package.json', root)
const packageText = readFileSync(packageUrl, 'utf8')
const current = JSON.parse(packageText).version
if (!isAfter(version, current)) {
  fail(`${version} doesn't come after the current version, ${current}.`)
}

const changelogUrl = new URL('CHANGELOG.md', root)
const changelog = readFileSync(changelogUrl, 'utf8')
const unreleased = /^## \[Unreleased\]\n([\s\S]*?)(?=^## \[)/m.exec(changelog)
if (!unreleased?.[1].trim()) {
  fail("CHANGELOG.md's [Unreleased] section is empty.")
}

const now = new Date()
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
  .map((part) => String(part).padStart(2, '0'))
  .join('-')
writeFileSync(
  changelogUrl,
  changelog.replace(
    '## [Unreleased]\n',
    `## [Unreleased]\n\n## [${version}] - ${today}\n`,
  ),
)
writeFileSync(
  packageUrl,
  packageText.replace(`"version": "${current}"`, `"version": "${version}"`),
)

// the fixture records the version, so it is written after the bump
execFileSync('pnpm', ['db:release-fixture'], {
  cwd: new URL('frontend/', root),
  stdio: 'inherit',
})

git('add', 'CHANGELOG.md', 'package.json', 'frontend/app/db/releaseFixture.sql')
git('commit', '-m', `Release ${version}`)
console.log(
  `Committed "Release ${version}". Merge it into prod and push prod to publish it.`,
)
