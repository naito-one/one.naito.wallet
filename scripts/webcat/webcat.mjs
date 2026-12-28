#!/usr/bin/env node
// enroll a domain in WEBCAT, sign a build of the web app for it, and check the signature (docs/living/webcat.md)
// a folder holds what a domain serves under /.well-known/webcat/. It is named after the domain, and lives on the `webcat` branch
// needs sigsum-key and sigsum-submit on the PATH
//
// usage:
//   node scripts/webcat/webcat.mjs enroll <folder> <public key file>
//   node scripts/webcat/webcat.mjs sign <folder> <web files> <version> <key file>
//   node scripts/webcat/webcat.mjs check <folder> <web files> <version>

import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

const root = fileURLToPath(new URL('../../', import.meta.url))
// the logs and witnesses that `sigsum-policy show sigsum-generic-2025-1` lists. The enrollment holds a copy, so a change here needs a new enrollment
const policy = fileURLToPath(new URL('trust_policy', import.meta.url))

/**
 * How long the extension accepts a signed build, in seconds
 */
const MAX_AGE = 180 * 24 * 60 * 60

function webcat(...args) {
  execFileSync(join(root, 'node_modules/.bin/webcat'), args, {
    stdio: 'inherit',
  })
}

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))

/**
 * Get the Content-Security-Policy the backend sends. We read the source, since importing it needs Encore
 */
function contentSecurityPolicy() {
  const source = readFileSync(join(root, 'backend/lib/headers.ts'), 'utf8')
  const value = /'Content-Security-Policy':\s*"([^"]+)"/.exec(source)?.[1]
  if (!value) {
    throw new Error('backend/lib/headers.ts has no Content-Security-Policy')
  }
  return value
}

/**
 * Hashes of the WebAssembly code that PGlite compiles without a .wasm file: libraries of Postgres packed in pglite.data, and small wrappers it generates. The CLI only finds the .wasm files, and the extension blocks everything else. frontend/app/db/webcat.test.ts checks the list
 */
const wasm = readJson(fileURLToPath(new URL('wasm.json', import.meta.url)))

/**
 * Write the unsigned manifest of the web files into the directory `work`, and return its path
 */
function generateManifest(work, webFiles, version) {
  const config = join(work, 'webcat.config.json')
  const manifest = join(work, 'manifest.json')
  writeFileSync(
    config,
    JSON.stringify({
      version,
      default_csp: contentSecurityPolicy(),
      // the page the server sends at any address without a file
      fallbacks: ['/200.html'],
      wasm,
    }),
  )
  webcat(
    ...['manifest', 'generate', '--config', config, '--policy-file', policy],
    ...['--directory', webFiles, '--output', manifest],
  )
  return manifest
}

function enroll(folder, publicKey) {
  webcat(
    ...['enrollment', 'create', '--policy-file', policy],
    ...['--signer', publicKey, '--threshold', '1', '--max-age', `${MAX_AGE}`],
    ...['--output', join(folder, 'enrollment.json')],
  )
}

function sign(work, folder, webFiles, version, key) {
  const enrollment = join(folder, 'enrollment.json')
  const signed = join(work, 'signed.json')
  webcat(
    ...[
      'manifest',
      'sign',
      '--input',
      generateManifest(work, webFiles, version),
    ],
    ...['--enrollment', enrollment, '--policy-file', policy, '--key', key],
    // the log limits submissions per domain. The domain's _sigsum_v1 TXT record holds the public key
    ...['--token-signing-key', key, '--token-domain', basename(folder)],
    ...['--output', signed],
  )
  webcat(
    ...['bundle', 'create', '--enrollment', enrollment, '--manifest', signed],
    ...['--directory', webFiles, '--well-known', folder],
  )
}

/**
 * Throws unless the folder's bundle is signed for its enrollment and lists exactly the web files
 */
function check(work, folder, webFiles, version) {
  const bundle = join(folder, 'bundle.json')
  webcat('manifest', 'verify', bundle)
  webcat('history', 'check', '--well-known', folder)

  // the timestamp comes from the log, so it differs between two manifests of the same files
  const { timestamp: _signed, ...signed } = readJson(bundle).manifest
  const { timestamp: _built, ...built } = readJson(
    generateManifest(work, webFiles, version),
  ).manifest
  if (!isDeepStrictEqual(signed, built)) {
    const paths = Object.keys({ ...signed.files, ...built.files }).filter(
      (path) => signed.files[path] !== built.files[path],
    )
    throw new Error(
      `The signed manifest doesn't match this build. Version ${signed.version} is signed, ${version} is built. Files that differ: ${paths.join(', ') || 'none'}`,
    )
  }
}

const [command, folder, ...args] = process.argv.slice(2)
const argumentCount = { enroll: 1, sign: 3, check: 2 }[command]
if (!folder || args.length !== argumentCount) {
  console.error('The usage is at the top of scripts/webcat/webcat.mjs')
  process.exit(2)
}

const work = mkdtempSync(join(tmpdir(), 'webcat-'))
try {
  if (command === 'enroll') {
    enroll(resolve(folder), ...args)
  } else if (command === 'sign') {
    sign(work, resolve(folder), ...args)
  } else {
    check(work, resolve(folder), ...args)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  rmSync(work, { recursive: true })
}
