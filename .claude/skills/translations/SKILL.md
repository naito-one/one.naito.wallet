---
name: translations
description: Fill in missing UI translations in frontend/i18n/locales/. Use when asked to "complete the translation", "write missing translations", "translate the locale files", or to add a language, with or without a named target language.
---

# Missing translations

Add the strings a locale file is missing, from the reference locale, without touching what is already translated.

## Scope

- A target language was named: only that locale file.
- No target language was named: every locale file in `frontend/i18n/locales/` except the reference one.
- The reference is the English version in `en.ts`, which is `defaultLocale` in `frontend/nuxt.config.ts`, unless the user names another source.

## Steps

1. Compare the reference against each target file directly.
2. Read the reference file and each target file. Read nothing else — each string carries a JSDoc comment with the context you need, and opening pages or components for it is wasted work.
3. Read the project's `README.md` to get context about what kind of application you are working on. If the README mentions other documentation pertinent to choosing accurate contextualized translations, read those too.
4. Write the missing keys into each target file, in the same order and nesting as the reference.
5. Run Prettier on the files you edited, from `frontend/`: `pnpm exec prettier --write i18n/locales/<file>`.
6. Typecheck with `pnpm typecheck` from `frontend/`, to catch a broken object literal. Do not run tests — a translation change cannot break them.
7. Do not report the keys you added. Report any wording choice that was a judgement call, with the alternative you rejected.

Run every `pnpm` command under Node 22: prefix `PATH="$HOME/.nvm/versions/node/v22.20.0/bin:$PATH"`.

## A new language

Name the file after the language's ISO 639-1 code: `fr.ts`, `it.ts`. Copy the reference file's whole structure, translate every value, then register the locale in `frontend/nuxt.config.ts` under `i18n.locales`:

```ts
{
  code: 'fr',
  language: 'fr-CH',
  file: 'fr.ts',
  name: 'Français'
}
```

The `language` tag carries a region. Match the region to the most common region for that language, unless the user specified a region.

Also add a new entry in the component `frontend/app/components/settings/LanguageSelector.vue` under `languageToCountry` if it's missing for the new language. This country code is used to derive the Unicode for the corresponding flag.

Also add the language's CLDR plural rule to `frontend/i18n/i18n.config.ts` under `pluralRules`, reusing one of the rules already defined there if it fits. Without an entry, vue-i18n falls back to a rule that only picks between a singular and a plural.

## Rules for the file

- Reproduce each JSDoc comment from the reference verbatim. Never translate a comment.
- The file ends with `as const`, like the reference.
- A key whose comment says to not translate it keeps the reference value.
- Never edit an existing translation. The one exception is a key whose reference value or comment changed meaning: retranslate that one, and say so in the report.
- If the JSDoc was updated in the reference, reflect that change in the file you're editing

## Rules for the text

- Keep the vibe of the reference string. Here that is light, friendly and informative, so avoid stiff officialese where the English is casual.
- Keep punctuation that carries tone, such as the `:(` at the end of a string.
- Aim for roughly the same character count as the reference, since the string has to fit the same button or label. Readability wins whenever the two conflict: a longer natural sentence beats a cramped one.
- Use the neutral form in languages that have one.
- Prefer wording that is simply not gendered, such as an infinitive or a role noun that covers everyone.
- Only when no neutral wording fits, use the inclusive form that is most common in the target language and already used in that file: `point médian` in French (`utilisateur·rice`), `Doppelpunkt` in German (`Nutzer:innen`).
- Keep one term per concept across the file, and reuse the term the file already uses for it.
- For plural branches, produce as many branches as the locale's rule in `frontend/i18n/i18n.config.ts` can return, in the order that rule returns them, no matter the amount in the reference.
