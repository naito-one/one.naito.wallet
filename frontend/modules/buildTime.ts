import { glob, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'

/**
 * Replace every time between `from` and `to` that Nuxt wrote in the generated pages and in its build manifests with `time`. All three are in ms
 */
export async function replaceBuildTimes(
  publicDir: string,
  { from, to, time }: { from: number; to: number; time: number },
) {
  for await (const file of glob(['**/*.html', '_nuxt/builds/**/*.json'], {
    cwd: publicDir,
  })) {
    const path = join(publicDir, file)
    const content = await readFile(path, 'utf8')
    await writeFile(
      path,
      content.replace(/\b\d{13}\b/g, (number) =>
        Number(number) >= from && Number(number) <= to ? String(time) : number,
      ),
    )
  }
}

export default defineNuxtModule({
  meta: { name: 'buildTime' },
  setup(_options, nuxt) {
    // the time of the commit in seconds, set by scripts/build-web.sh so that two builds of a commit give the same files
    const epoch = process.env.SOURCE_DATE_EPOCH
    if (!epoch) {
      return
    }
    const from = Date.now()
    // the service worker holds the hash of every page, and we write it after this hook
    nuxt.hook('nitro:build:public-assets', (nitro) =>
      replaceBuildTimes(nitro.options.output.publicDir, {
        from,
        to: Date.now(),
        time: Number(epoch) * 1000,
      }),
    )
  },
})
