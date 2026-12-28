import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import allowed from '../../../scripts/webcat/wasm.json'
import { createTestDatabase } from './testing'

afterEach(() => vi.unstubAllGlobals())

const hash = (code: Uint8Array) =>
  createHash('sha256').update(code).digest('base64url')

/**
 * Record the hash of all the WebAssembly code compiled from now on
 */
function recordCompiled() {
  const compiled = new Set<string>()
  const record = (code: BufferSource | WebAssembly.Module) => {
    if (code instanceof WebAssembly.Module) {
      return
    }
    compiled.add(
      hash(
        ArrayBuffer.isView(code)
          ? new Uint8Array(code.buffer, code.byteOffset, code.byteLength)
          : new Uint8Array(code),
      ),
    )
  }
  const { instantiate, compile, Module } = WebAssembly
  vi.stubGlobal(
    'WebAssembly',
    Object.create(WebAssembly, {
      instantiate: {
        value: (code: BufferSource, imports?: WebAssembly.Imports) => {
          record(code)
          return instantiate(code, imports)
        },
      },
      compile: {
        value: (code: BufferSource) => {
          record(code)
          return compile(code)
        },
      },
      Module: {
        value: new Proxy(Module, {
          construct(target, [code]: [BufferSource]) {
            record(code)
            return new target(code)
          },
        }),
      },
    }),
  )
  return compiled
}

// WEBCAT blocks any other code, and the app then never opens its database. After an upgrade of PGlite, copy the hashes this test received into wasm.json
it('the database only compiles the WebAssembly code that scripts/webcat/wasm.json and the .wasm files of PGlite hold', async () => {
  const dist = dirname(
    createRequire(import.meta.url).resolve('@electric-sql/pglite'),
  )
  const files = await Promise.all(
    ['pglite.wasm', 'initdb.wasm'].map(async (name) =>
      hash(await readFile(join(dist, name))),
    ),
  )
  const compiled = recordCompiled()
  const database = await createTestDatabase()
  await database.close()

  expect([...compiled].filter((code) => !files.includes(code)).sort()).toEqual(
    [...allowed].sort(),
  )
})
