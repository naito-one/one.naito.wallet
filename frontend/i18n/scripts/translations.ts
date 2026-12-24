// finds the keys each locale file is missing or holds a stale translation for, then writes the new translations into the locale files
// `extract <dir> [locale...]` writes <dir>/<locale>.json with the strings to translate
// `apply <dir> [locale...]` reads the translations from <dir>/<locale>.out.json, a { key: translation } object
// without a locale, both cover every locale file except en.ts
// with `--all`, both treat the locale file as empty, so every key is translated again and apply writes the whole file in en.ts order
// a key is stale when its value or comment in en.ts changed since the key was last edited in the locale file
// git blame on the locale file tells us when that edit happened, uncommitted changes included. We compare en.ts at that commit with en.ts now
// a translation can still fit after en.ts changed. Its line then stays the same, and git blame can't tell it was checked
// apply records such a key in confirmed.json, with a fingerprint of the English it was checked against
// apply only touches the lines of the keys it inserts, replaces or removes, so git blame keeps the dates of every other translation

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const i18nDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const localesDir = join(i18nDir, 'locales')
const reference = 'en'
const confirmedPath = join(i18nDir, 'confirmed.json')

/**
 * The translations checked as still correct after en.ts changed, by locale then key. Each holds the fingerprint of the English they were checked against
 */
type Confirmed = Record<string, Record<string, string>>

function readConfirmed(): Confirmed {
  return existsSync(confirmedPath)
    ? (JSON.parse(readFileSync(confirmedPath, 'utf8')) as Confirmed)
    : {}
}

/**
 * A string of a locale file, with the positions apply needs to edit it
 */
interface Leaf {
  kind: 'leaf'
  property: ts.PropertyAssignment
  value: string
  /**
   * The raw JSDoc comment, `/**` to `*\/` included
   */
  comment?: ts.CommentRange & { text: string }
  firstLine: number
  lastLine: number
}

interface Branch {
  kind: 'branch'
  property?: ts.PropertyAssignment
  /**
   * Line of the object's key. Unset for the root
   */
  line?: number
  object: ts.ObjectLiteralExpression
  children: Map<string, Node>
}

type Node = Leaf | Branch

interface LocaleFile {
  path: string
  text: string
  root: Branch
}

interface Item {
  key: string
  en: string
  comment?: string
  /**
   * Set when the key is stale. Holds the current translation, and what en.ts said when that translation was written
   *
   * `changed` is `value` when the English text changed. It is `comment` when only the comment changed
   */
  previous?: {
    changed: 'value' | 'comment'
    en?: string
    comment?: string
    translation: string
  }
}

function parseLocale(path: string, text: string): LocaleFile {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)
  const exported = source.statements.find(ts.isExportAssignment)
  let expression = exported?.expression
  while (
    expression &&
    (ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression))
  ) {
    expression = expression.expression
  }
  if (!expression || !ts.isObjectLiteralExpression(expression)) {
    throw new Error(`${path}: expected \`export default { ... } as const\``)
  }

  const lineOf = (position: number) =>
    source.getLineAndCharacterOfPosition(position).line

  function branch(
    object: ts.ObjectLiteralExpression,
    property?: ts.PropertyAssignment,
  ): Branch {
    const children = new Map<string, Node>()
    for (const child of object.properties) {
      if (!ts.isPropertyAssignment(child)) {
        throw new Error(
          `${path}:${lineOf(child.getStart()) + 1}: expected \`key: value\``,
        )
      }
      const name =
        ts.isIdentifier(child.name) ||
        ts.isStringLiteral(child.name) ||
        ts.isNumericLiteral(child.name)
          ? child.name.text
          : undefined
      if (name === undefined) {
        throw new Error(
          `${path}:${lineOf(child.getStart()) + 1}: expected a plain key`,
        )
      }
      // en.ts checks a section against a type with `satisfies`
      const initializer = ts.isSatisfiesExpression(child.initializer)
        ? child.initializer.expression
        : child.initializer
      if (ts.isObjectLiteralExpression(initializer)) {
        children.set(name, branch(initializer, child))
      } else if (
        ts.isStringLiteral(initializer) ||
        ts.isNoSubstitutionTemplateLiteral(initializer)
      ) {
        const range = ts
          .getLeadingCommentRanges(text, child.getFullStart())
          ?.findLast((r) => text.startsWith('/**', r.pos))
        const comment = range && {
          ...range,
          text: text.slice(range.pos, range.end),
        }
        children.set(name, {
          kind: 'leaf',
          property: child,
          value: initializer.text,
          comment,
          firstLine: lineOf(comment?.pos ?? child.getStart()),
          lastLine: lineOf(child.end),
        })
      } else {
        throw new Error(
          `${path}:${lineOf(child.getStart()) + 1}: expected a string or an object`,
        )
      }
    }
    return {
      kind: 'branch',
      property,
      line: property && lineOf(property.getStart()),
      object,
      children,
    }
  }

  return { path, text, root: branch(expression) }
}

function* leaves(node: Branch, prefix = ''): Generator<[string, Leaf]> {
  for (const [name, child] of node.children) {
    const key = prefix ? `${prefix}.${name}` : name
    if (child.kind === 'leaf') yield [key, child]
    else yield* leaves(child, key)
  }
}

function find(root: Branch, key: string): Node | undefined {
  let node: Node | undefined = root
  for (const name of key.split('.')) {
    node = node?.kind === 'branch' ? node.children.get(name) : undefined
  }
  return node
}

/**
 * Get the objects holding the key, outermost first, without the root
 */
function ancestors(root: Branch, key: string): Branch[] {
  const result: Branch[] = []
  let node: Node | undefined = root
  for (const name of key.split('.').slice(0, -1)) {
    node = node?.kind === 'branch' ? node.children.get(name) : undefined
    if (node?.kind !== 'branch') break
    result.push(node)
  }
  return result
}

/**
 * Get the comment's text without its `*` decoration. A reindented comment then compares equal
 */
function commentText(comment?: { text: string }) {
  return comment?.text
    .replace(/^\/\*\*|\*\/$/g, '')
    .split('\n')
    .map((line) => line.replace(/^\s*\*?\s?/, '').trimEnd())
    .join('\n')
    .trim()
}

function git(...args: string[]) {
  return execFileSync('git', args, {
    cwd: localesDir,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  })
}

/**
 * Rank commits from oldest to newest along HEAD's history. Uncommitted changes rank above every commit
 */
const commitRank = (() => {
  const commits = git('rev-list', '--topo-order', '--reverse', 'HEAD')
    .trim()
    .split('\n')
  const ranks = new Map(commits.map((sha, index) => [sha, index]))
  return (sha: string) => ranks.get(sha) ?? Infinity
})()

const uncommitted = '0'.repeat(40)

/**
 * Get the commit that last changed each line of a file. Uncommitted lines get the all-zero hash
 */
function blame(path: string): string[] {
  if (!existsSync(path)) return []
  const tracked = git('ls-files', path).trim() !== ''
  if (!tracked)
    return readFileSync(path, 'utf8')
      .split('\n')
      .map(() => uncommitted)
  const lines: string[] = []
  for (const line of git('blame', '--line-porcelain', path).split('\n')) {
    const header = /^([0-9a-f]{40}) \d+ (\d+)/.exec(line)
    if (header) lines[Number(header[2]) - 1] = header[1]!
  }
  return lines
}

const referenceAt = (() => {
  const cache = new Map<string, LocaleFile | undefined>()
  return (sha: string) => {
    if (sha === uncommitted) return readLocale(reference)
    if (!cache.has(sha)) {
      let text: string | undefined
      try {
        text = git('show', `${sha}:./${reference}.ts`)
      } catch {
        // en.ts didn't exist yet at that commit
      }
      cache.set(
        sha,
        text === undefined
          ? undefined
          : parseLocale(`${sha}:${reference}.ts`, text),
      )
    }
    return cache.get(sha)
  }
})()

function readLocale(locale: string, empty = false): LocaleFile {
  const path = join(localesDir, `${locale}.ts`)
  const text =
    existsSync(path) && !empty
      ? readFileSync(path, 'utf8')
      : 'export default {\n} as const\n'
  return parseLocale(path, text)
}

/**
 * Get the number of plural branches each locale needs, by running the rules in i18n.config.ts
 */
async function pluralBranches(): Promise<Record<string, number>> {
  const global = globalThis as { defineI18nConfig?: unknown }
  global.defineI18nConfig = (config: unknown) => config
  const { default: config } = (await import(
    join(i18nDir, 'i18n.config.ts')
  )) as {
    default: () => { pluralRules: Record<string, (count: number) => number> }
  }
  const counts: Record<string, number> = {}
  for (const [locale, rule] of Object.entries(config().pluralRules)) {
    let highest = 0
    for (let count = 0; count <= 1000; count++)
      highest = Math.max(highest, rule(count))
    counts[locale] = highest + 1
  }
  return counts
}

/**
 * Straighten curly quotes and collapse whitespace. A typographic fix in en.ts then doesn't ask for a new translation
 */
const typography = (value: string) =>
  value.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim()

/**
 * Get a short hash of the English text and comment of a key. It changes whenever the key would need a new translation
 */
const fingerprint = (en: Leaf) =>
  createHash('sha256')
    .update(`${typography(en.value)}\n${commentText(en.comment)}`)
    .digest('hex')
    .slice(0, 12)

const isPlural = (value: string) => value.includes('|')

const placeholders = (value: string) =>
  [...new Set(value.match(/\{\w+\}/g) ?? [])].sort().join(' ')

interface Analysis {
  missing: string[]
  stale: Map<string, NonNullable<Item['previous']>>
  obsolete: string[]
}

function analyse(
  enFile: LocaleFile,
  target: LocaleFile,
  confirmed: Record<string, string> = {},
): Analysis {
  const lines = blame(target.path)
  const missing: string[] = []
  const stale = new Map<string, NonNullable<Item['previous']>>()
  for (const [key, en] of leaves(enFile.root)) {
    const translated = find(target.root, key)
    if (translated?.kind !== 'leaf') {
      missing.push(key)
      continue
    }
    // the lines of the objects holding the key count too. Moving keys under a renamed object only changes that object's line
    const keyLines = ancestors(target.root, key).map((branch) => branch.line!)
    for (let line = translated.firstLine; line <= translated.lastLine; line++)
      keyLines.push(line)
    let newest = lines[translated.firstLine] ?? uncommitted
    for (const line of keyLines) {
      const sha = lines[line] ?? uncommitted
      if (commitRank(sha) > commitRank(newest)) newest = sha
    }
    const then = referenceAt(newest)
    const before = then && find(then.root, key)
    const sameValue =
      before?.kind === 'leaf' &&
      typography(before.value) === typography(en.value)
    const sameComment =
      before?.kind === 'leaf' &&
      commentText(before.comment) === commentText(en.comment)
    if ((!sameValue || !sameComment) && confirmed[key] !== fingerprint(en)) {
      stale.set(key, {
        changed: sameValue ? 'comment' : 'value',
        en: before?.kind === 'leaf' ? before.value : undefined,
        comment:
          before?.kind === 'leaf' ? commentText(before.comment) : undefined,
        translation: translated.value,
      })
    }
  }
  const obsolete = [...leaves(target.root)]
    .map(([key]) => key)
    .filter((key) => find(enFile.root, key)?.kind !== 'leaf')
  return { missing, stale, obsolete }
}

/**
 * Get the current translations of the other keys in the object at `parentKey`. The translator reuses their terms
 */
function siblings(
  enFile: LocaleFile,
  target: LocaleFile,
  parentKey: string,
  pending: Set<string>,
) {
  const parent = parentKey ? find(target.root, parentKey) : target.root
  if (parent?.kind !== 'branch') return undefined
  const result: Record<string, string> = {}
  for (const [name, child] of parent.children) {
    const childKey = parentKey ? `${parentKey}.${name}` : name
    if (
      child.kind === 'leaf' &&
      !pending.has(childKey) &&
      find(enFile.root, childKey)
    )
      result[name] = child.value
  }
  return Object.keys(result).length ? result : undefined
}

function targetLocales(requested: string[]) {
  if (requested.length) return requested
  return readdirSync(localesDir)
    .filter((file) => file.endsWith('.ts') && file !== `${reference}.ts`)
    .map((file) => file.slice(0, -3))
}

async function extract(dir: string, requested: string[]) {
  mkdirSync(dir, { recursive: true })
  const enFile = readLocale(reference)
  for (const [key, en] of leaves(enFile.root)) {
    if (/\{(n|count)\}/.test(en.value) && !isPlural(en.value))
      console.warn(
        `${key} shows a count but isn't a plural message, so no language can pluralise it`,
      )
  }
  const branches = await pluralBranches()
  const confirmed = readConfirmed()
  for (const locale of targetLocales(requested)) {
    if (!branches[locale])
      throw new Error(`i18n.config.ts has no plural rule for ${locale}`)
    const target = readLocale(locale, regenerate)
    const { missing, stale, obsolete } = analyse(
      enFile,
      target,
      confirmed[locale],
    )
    const pending = new Set([...missing, ...stale.keys()])
    const items: Item[] = []
    const context: Record<string, Record<string, string>> = {}
    for (const [key, en] of leaves(enFile.root)) {
      if (!pending.has(key)) continue
      items.push({
        key,
        en: en.value,
        comment: commentText(en.comment),
        previous: stale.get(key),
      })
      const parentKey = key.split('.').slice(0, -1).join('.')
      const translated =
        parentKey in context
          ? undefined
          : siblings(enFile, target, parentKey, pending)
      if (translated) context[parentKey] = translated
    }
    const summary = `${locale}: ${missing.length} missing, ${stale.size} stale, ${obsolete.length} obsolete`
    if (!items.length) {
      console.log(`${summary}, nothing to translate`)
      continue
    }
    const file = join(dir, `${locale}.json`)
    writeFileSync(
      file,
      JSON.stringify(
        { locale, pluralBranches: branches[locale], siblings: context, items },
        null,
        2,
      ),
    )
    console.log(`${summary} -> ${file}`)
  }
}

function quote(value: string) {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`
}

/**
 * Build the text of a new property, with its comment copied from en.ts. Returns undefined when none of its strings were translated
 */
function propertyText(
  name: string,
  en: Node,
  key: string,
  translations: Map<string, string>,
  depth: number,
): string | undefined {
  const indent = '  '.repeat(depth)
  const keyText = /^[A-Za-z_$][\w$]*$/.test(name) ? name : quote(name)
  if (en.kind === 'leaf') {
    const translation = translations.get(key)
    if (translation === undefined) return undefined
    const comment = en.comment ? `${indent}${en.comment.text}\n` : ''
    return `${comment}${indent}${keyText}: ${quote(translation)}`
  }
  const children = [...en.children]
    .map(([childName, child]) =>
      propertyText(
        childName,
        child,
        `${key}.${childName}`,
        translations,
        depth + 1,
      ),
    )
    .filter((text) => text !== undefined)
  if (!children.length) return undefined
  return `${indent}${keyText}: {\n${children.map((text) => `${text},\n`).join('')}${indent}}`
}

interface Edit {
  start: number
  end: number
  text: string
}

function edits(
  enFile: LocaleFile,
  target: LocaleFile,
  analysis: Analysis,
  translations: Map<string, string>,
): Edit[] {
  const result: Edit[] = []
  const { text } = target

  function walk(en: Branch, translated: Branch, prefix: string, depth: number) {
    let previous: Node | undefined
    // consecutive new keys go in as one edit, since separate edits at one position would land in reverse order
    let inserted: string[] = []
    const insert = () => {
      if (!inserted.length) return
      if (previous) {
        const end = (
          previous.kind === 'leaf' ? previous.property : previous.property!
        ).end
        result.push({
          start: end,
          end,
          text: inserted.map((text) => `,\n${text}`).join(''),
        })
      } else {
        const start = translated.object.getStart() + 1
        result.push({
          start,
          end: start,
          text: inserted.map((text) => `\n${text},`).join(''),
        })
      }
      inserted = []
    }
    for (const [name, enChild] of en.children) {
      const key = prefix ? `${prefix}.${name}` : name
      const existing = translated.children.get(name)
      if (existing && existing.kind === enChild.kind) {
        if (existing.kind === 'branch') {
          walk(enChild as Branch, existing, key, depth + 1)
        } else if (analysis.stale.has(key) && translations.has(key)) {
          const initializer = existing.property.initializer
          const translation = translations.get(key)!
          if (translation !== existing.value) {
            result.push({
              start: initializer.getStart(),
              end: initializer.end,
              text: quote(translation),
            })
          }
          const enComment = (enChild as Leaf).comment
          if (enComment && existing.comment) {
            result.push({
              start: existing.comment.pos,
              end: existing.comment.end,
              text: enComment.text,
            })
          } else if (enComment) {
            const start = existing.property.getStart()
            result.push({
              start,
              end: start,
              text: `${enComment.text}\n${'  '.repeat(depth)}`,
            })
          }
        }
        insert()
        previous = existing
        continue
      }
      // a key that changed from a string to an object or back is removed as obsolete and inserted again
      const text = propertyText(name, enChild, key, translations, depth)
      if (text !== undefined) inserted.push(text)
    }
    insert()
    for (const [name, child] of translated.children) {
      const enChild = en.children.get(name)
      if (enChild && enChild.kind === child.kind) continue
      const property = child.kind === 'leaf' ? child.property : child.property!
      let end = property.end
      while (/\s/.test(text[end] ?? '')) end++
      if (text[end] === ',') end++
      result.push({ start: property.getFullStart(), end, text: '' })
    }
  }

  walk(enFile.root, target.root, '', 1)
  return result
}

async function apply(dir: string, requested: string[]) {
  const enFile = readLocale(reference)
  const branches = await pluralBranches()
  const confirmed = readConfirmed()
  let failed = false
  for (const locale of targetLocales(requested)) {
    const file = join(dir, `${locale}.out.json`)
    if (!existsSync(file)) {
      console.log(`${locale}: no ${file}, skipped`)
      continue
    }
    const target = readLocale(locale, regenerate)
    const analysis = analyse(enFile, target, confirmed[locale])
    const pending = new Set([...analysis.missing, ...analysis.stale.keys()])
    const translations = new Map<string, string>()
    const problems: string[] = []
    for (const [key, translation] of Object.entries(
      JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>,
    )) {
      const en = find(enFile.root, key)
      if (!pending.has(key) || en?.kind !== 'leaf') {
        problems.push(`${key}: not a key waiting for a translation, ignored`)
      } else if (typeof translation !== 'string' || !translation.trim()) {
        problems.push(`${key}: empty or not a string`)
      } else if (placeholders(translation) !== placeholders(en.value)) {
        problems.push(
          `${key}: placeholders ${placeholders(translation) || 'none'} instead of ${placeholders(en.value) || 'none'}`,
        )
      } else if (
        isPlural(en.value) &&
        translation.split('|').length !== branches[locale]
      ) {
        problems.push(
          `${key}: ${translation.split('|').length} plural branches instead of ${branches[locale]}`,
        )
      } else {
        translations.set(key, translation)
      }
    }
    const untranslated = [...pending].filter((key) => !translations.has(key))

    const localeConfirmed = (confirmed[locale] ??= {})
    for (const [key, previous] of analysis.stale) {
      if (translations.get(key) === previous.translation) {
        localeConfirmed[key] = fingerprint(find(enFile.root, key) as Leaf)
      }
    }
    // an entry is only needed while it matches en.ts
    for (const [key, hash] of Object.entries(localeConfirmed)) {
      const en = find(enFile.root, key)
      if (en?.kind !== 'leaf' || fingerprint(en) !== hash) {
        delete localeConfirmed[key]
      }
    }

    const changes = edits(enFile, target, analysis, translations).sort(
      (a, b) => b.start - a.start || b.end - a.end,
    )
    let text = target.text
    for (const change of changes)
      text = text.slice(0, change.start) + change.text + text.slice(change.end)
    writeFileSync(target.path, text)

    console.log(
      `${locale}: ${translations.size} written, ${analysis.obsolete.length} obsolete removed, ${untranslated.length} still waiting`,
    )
    for (const problem of problems) console.log(`  ${problem}`)
    for (const key of untranslated) console.log(`  waiting: ${key}`)
    if (problems.length || untranslated.length) failed = true
  }
  const sorted = Object.fromEntries(
    Object.entries(confirmed)
      .filter(([, keys]) => Object.keys(keys).length)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([locale, keys]) => [
        locale,
        Object.fromEntries(
          Object.entries(keys).sort(([a], [b]) => a.localeCompare(b)),
        ),
      ]),
  )
  writeFileSync(confirmedPath, `${JSON.stringify(sorted, null, 2)}\n`)
  if (failed) process.exitCode = 1
}

const args = process.argv.slice(2)
const regenerate = args.includes('--all')
const [command, dir, ...locales] = args.filter((arg) => arg !== '--all')
if ((command !== 'extract' && command !== 'apply') || !dir) {
  console.error(
    'usage: translations.ts extract|apply [--all] <dir> [locale...]',
  )
  process.exit(2)
}
await (command === 'extract'
  ? extract(resolve(dir), locales)
  : apply(resolve(dir), locales))
