---
name: translations
description: Fill in missing UI translations in frontend/i18n/locales/, or regenerate a locale from scratch. Use when asked to "complete the translation", "write missing translations", "translate the locale files", "regenerate a translation", or to add a language, with or without a named target language.
---

# Missing translations

`frontend/i18n/scripts/translations.ts` finds the work and edits the locale files. The translating is done by one Sonnet subagent per locale. Your job is to run the script, hand each subagent its file, and apply the result. Don't read the locale files, the README or any page yourself.

The reference is `en.ts`, the `defaultLocale` in `frontend/nuxt.config.ts`. A target language named by the user limits the run to that locale. Otherwise the run covers every other locale file.

When the user asks to regenerate or retranslate a locale, pass `--all` to the first extract and the first apply. The script then ignores the existing translations, sends every key, and apply writes the whole file again in en.ts order.

## Steps

All commands run from `frontend/`. `<dir>` is a `translations` folder in your scratchpad, given as an absolute path.

1. Run `pnpm translations:extract <dir> [locale...]`. It prints how many keys each locale is missing, holds stale or holds but en.ts no longer has, and writes `<dir>/<locale>.json` for each locale with work to do. A stale key is one whose value or comment in en.ts changed since its translation was last edited, which the script finds with git blame.
2. Spawn one subagent per locale that has a file, all in the same message, with `model: "sonnet"`, `effort: "low"` and the prompt below.
3. Run `pnpm translations:apply <dir> [locale...]`. It inserts missing keys in en.ts order, replaces stale values, copies each key's comment from en.ts and removes keys en.ts no longer has. A stale key whose translation and comment both stay the same goes in `frontend/i18n/confirmed.json`, which keeps extract from asking for it again until en.ts changes it. It rejects a translation whose `{placeholders}` or plural branch count differ from what the key needs, and lists every key still waiting.
4. If apply listed problems, send each affected subagent its lines of the apply output and ask for a corrected `<locale>.out.json`. The corrected file only needs the rejected keys. Then run apply again, without `--all`, so the keys already written stay.
5. Report the judgement calls the subagents raised, with the alternative they rejected. Don't list the keys that were added. Report any key a subagent retranslated although only its comment changed.

## Subagent prompt

Fill in `<locale>`, the language name, `<dir>` and `<glossary>`, the absolute path of `docs/translations/<locale>.md`:

> Translate UI strings of naito Wallet into <language> (`<locale>`). naito Wallet is a local-first, end-to-end encrypted money tracking app. Read `<glossary>` and `<dir>/<locale>.json`, and nothing else. Write `<dir>/<locale>.out.json` as one JSON object mapping each item's `key` to its translation. Don't edit any other file.
>
> Each item has the English text `en` and a `comment` saying where the string is shown. The top-level `siblings` maps the key of each object holding an item, such as `pages.signup` for `pages.signup.title`, to the current translations of its other keys. Use the glossary's term for every concept it lists, and the siblings' terms for the rest, so one concept keeps one term across the app. An item with `previous` already has a translation, `previous.translation`:
>
> - `previous.changed` is `value`: the English changed from `previous.en`. Translate the new text, keeping the existing translation's terms.
> - `previous.changed` is `comment`: only the comment changed, from `previous.comment`. Return `previous.translation` unchanged, unless the new comment shows the string means something else.
>
> Rules for the text:
>
> - Address the user formally: `vous` in French, `Sie` in German, `usted` in Spanish, です/ます in Japanese, and the polite register of any other language that has one. Keep an existing translation's informal address only when its item is `comment`-only.
> - Keep the tone of the English. It is light, friendly and informative, so stay warm within the formal register rather than turning into stiff officialese. Keep punctuation that carries tone, such as a closing `:(`.
> - Aim for roughly the English character count, since the string fits the same button or label. Pick the natural sentence over a cramped one when the two conflict.
> - Keep every `{placeholder}` exactly as written.
> - A comment that says not to translate a string means you return the English unchanged.
> - Use the neutral form where the language has one. Prefer wording that isn't gendered at all, such as an infinitive or a role noun covering everyone. Only when nothing neutral fits, use the language's most common inclusive form, the one the siblings already use: point médian in French (`utilisateur·rice`), Doppelpunkt in German (`Nutzer:innen`).
> - An English value containing `|` is a plural message. Write exactly `pluralBranches` branches separated by `|`, in the order of the CLDR plural categories for the language, whatever the number of English branches.
>
> Don't overthink it. Reply with only the wording choices that were a real judgement call, each with the alternative you rejected, and any `comment` item you retranslated.

## A new language

Before running the script:

- Add the language's CLDR plural rule to `frontend/i18n/i18n.config.ts` under `pluralRules`, reusing a rule already defined there if it fits. The script reads the branch count from it. Without an entry, vue-i18n falls back to a rule that only picks between a singular and a plural.
- Register the locale in `frontend/nuxt.config.ts` under `i18n.locales`. Name the file after the language's ISO 639-1 code, and give `language` the region where the language is most commonly spoken, unless the user named one:

  ```ts
  {
    code: 'fr',
    language: 'fr-CH',
    file: 'fr.ts',
    name: 'Français'
  }
  ```

- Add the language to `languageToCountry` in `frontend/app/components/settings/LanguageSelector.vue` if it's missing. We derive the flag from that country code.

Then run the steps with the new locale named. Apply creates the file. Once it exists, write `docs/translations/<locale>.md` from it, in the shape of the other glossaries.
