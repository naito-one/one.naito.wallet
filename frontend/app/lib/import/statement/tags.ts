/**
 * An element of an XML document, or of an OFX file in SGML
 */
export interface Tag {
  /**
   * Name without its namespace prefix
   */
  name: string
  /**
   * Attributes by their name without a namespace prefix
   */
  attributes: Record<string, string>
  text: string
  children: Tag[]
}

// in order: CDATA, a comment, a declaration or processing instruction, a closing tag, an opening tag, text. A lone < is text, as SGML writes it unescaped
const TOKEN =
  /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<[?!][^>]*>|<\/\s*([^\s>]+)\s*>|<([^\s>/!?]+)([^>]*?)(\/?)>|([^<]+|<)/g

const ATTRIBUTE = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
}

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, name) => {
    const lower = (name as string).toLowerCase()
    if (lower.startsWith('#')) {
      const code = lower.startsWith('#x')
        ? parseInt(lower.slice(2), 16)
        : Number(lower.slice(1))
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity
    }
    return ENTITIES[lower] ?? entity
  })
}

function localName(name: string): string {
  return name.slice(name.lastIndexOf(':') + 1)
}

function sameName(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}

/**
 * Read the elements of an XML or SGML document into a tree under a nameless root
 *
 * SGML leaves its leaf elements open, so an element holding text ends where the next one starts. A closing tag without a matching open element is ignored, and elements still open at the end of the text are closed
 */
export function readTags(text: string): Tag {
  const root: Tag = { name: '', attributes: {}, text: '', children: [] }
  const stack = [root]
  for (const match of text.matchAll(TOKEN)) {
    const [, cdata, closing, opening, attributes, selfClosing, plain] = match
    const top = stack.at(-1)!
    if (cdata !== undefined || plain !== undefined) {
      top.text += cdata ?? decodeEntities(plain!)
    } else if (closing !== undefined) {
      const name = localName(closing)
      const index = stack.findLastIndex((tag) => sameName(tag.name, name))
      if (index > 0) {
        stack.length = index
      }
    } else if (opening !== undefined) {
      if (stack.length > 1 && top.children.length === 0 && top.text.trim()) {
        stack.pop()
      }
      const tag: Tag = {
        name: localName(opening),
        attributes: {},
        text: '',
        children: [],
      }
      for (const [, name, double, single] of attributes!.matchAll(ATTRIBUTE)) {
        tag.attributes[localName(name!)] = decodeEntities(double ?? single!)
      }
      stack.at(-1)!.children.push(tag)
      if (!selfClosing) {
        stack.push(tag)
      }
    }
  }
  return root
}

/**
 * Get the children of `tag` named `name`, whatever the case
 */
export function children(tag: Tag | undefined, name: string): Tag[] {
  return tag?.children.filter((one) => sameName(one.name, name)) ?? []
}

/**
 * Get the first element at `path` below `tag`, each step of the path a child of the one before, such as `Acct/Id/IBAN`
 */
export function child(tag: Tag | undefined, path: string): Tag | undefined {
  let found = tag
  for (const name of path.split('/')) {
    found = children(found, name)[0]
  }
  return found
}

/**
 * Get every element below `tag` named one of `names`, at any depth, in the order of the document
 */
export function descendants(tag: Tag | undefined, ...names: string[]): Tag[] {
  return (tag?.children ?? []).flatMap((one) => [
    ...(names.some((name) => sameName(one.name, name)) ? [one] : []),
    ...descendants(one, ...names),
  ])
}

/**
 * Get the text of `tag`, or of the element at `path` below it, with its spaces collapsed. Null if there is none
 */
export function textOf(tag: Tag | undefined, path?: string): string | null {
  const found = path ? child(tag, path) : tag
  return found?.text.replace(/\s+/g, ' ').trim() || null
}
