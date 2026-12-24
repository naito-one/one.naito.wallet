import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..')

function readsCaller(dir: string): boolean {
  return readdirSync(join(root, dir))
    .filter(
      (file) =>
        file.endsWith('.ts') &&
        !file.endsWith('.test.ts') &&
        !file.endsWith('.middleware.ts'),
    )
    .some((file) => {
      const source = readFileSync(join(root, dir, file), 'utf8')
      return source.includes('getAuthData') || source.includes('auth: true')
    })
}

describe('apiKeysMiddleware', () => {
  const services = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((dir) => readdirSync(join(root, dir)).includes('encore.service.ts'))

  it.each(services.filter(readsCaller))(
    'is listed by the %s service, whose endpoints read the caller',
    (dir) => {
      const service = readFileSync(join(root, dir, 'encore.service.ts'), 'utf8')
      expect(service).toContain('apiKeysMiddleware')
    },
  )
})
