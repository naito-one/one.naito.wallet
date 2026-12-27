import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { replaceBuildTimes } from './buildTime'

const from = 1_790_000_000_000
const to = from + 60_000
const time = 1_780_000_000_000

let publicDir: string

beforeEach(async () => {
  publicDir = await mkdtemp(join(tmpdir(), 'build-time-'))
  await mkdir(join(publicDir, '_nuxt/builds/meta'), { recursive: true })
})

afterEach(() => rm(publicDir, { recursive: true }))

describe('replaceBuildTimes', () => {
  it.each([
    'login.html',
    '_nuxt/builds/latest.json',
    '_nuxt/builds/meta/a.json',
  ])('replaces only the times of the build in %s', async (file) => {
    const path = join(publicDir, file)
    await writeFile(path, `[${from + 5},${from - 1},${to + 1},"${from}0"]`)
    await replaceBuildTimes(publicDir, { from, to, time })
    expect(await readFile(path, 'utf8')).toBe(
      `[${time},${from - 1},${to + 1},"${from}0"]`,
    )
  })
})
