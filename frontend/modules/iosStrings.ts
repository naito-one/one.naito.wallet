import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import type { LocaleObject } from '@nuxtjs/i18n'

/**
 * Apple's name for a locale whose code differs from ours
 */
const APPLE_LANGUAGES: Record<string, string> = { zh: 'zh-Hans' }

type Messages = { [key: string]: string | Messages }

function flatten(messages: Messages, prefix: string): [string, string][] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}.${key}`, value]]
      : flatten(value, `${prefix}.${key}`),
  )
}

/**
 * Write the iOS app's string catalog, `ios/App/App/Localizable.xcstrings`, from the `iosShortcuts` section of every locale file, when building with `NATIVE=ios`
 *
 * The Swift code names each string by its key, such as `iosShortcuts.addPayment.title`. A string a locale lacks falls back to English
 */
export default defineNuxtModule({
  meta: { name: 'iosStrings' },
  async setup(_, nuxt) {
    if (process.env.NATIVE !== 'ios') {
      return
    }
    const strings: Record<string, { localizations: Record<string, unknown> }> =
      {}
    const locales = (nuxt.options.i18n?.locales ?? []) as LocaleObject[]
    for (const { code, file } of locales) {
      const { default: messages } = await import(
        join(nuxt.options.rootDir, 'i18n/locales', file as string)
      )
      for (const [key, value] of flatten(
        messages.iosShortcuts ?? {},
        'iosShortcuts',
      )) {
        strings[key] ??= { localizations: {} }
        strings[key].localizations[APPLE_LANGUAGES[code] ?? code] = {
          stringUnit: { state: 'translated', value },
        }
      }
    }
    await writeFile(
      join(nuxt.options.rootDir, 'ios/App/App/Localizable.xcstrings'),
      JSON.stringify(
        { sourceLanguage: 'en', strings, version: '1.0' },
        null,
        2,
      ),
    )
  },
})
