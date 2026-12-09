/**
 * Value of a SQLite cell
 */
export type SqliteValue = number | string | Uint8Array | null

export type SqliteRow = Record<string, SqliteValue>

/**
 * A SQLite database file, read-only. Reads the rows of a table on demand
 */
export interface SqliteFile {
  /**
   * Returns true if the file has a table named `name`
   */
  has(name: string): boolean
  /**
   * Get every row of `name`, by column name. Null if the file has no such table
   */
  table(name: string): SqliteRow[] | null
}

const MAGIC = 'SQLite format 3\0'

const LEAF_TABLE = 0x0d
const INTERIOR_TABLE = 0x05

/**
 * Returns true if `bytes` start like a SQLite database file
 */
export function isSqlite(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 100 &&
    new TextDecoder().decode(bytes.subarray(0, MAGIC.length)) === MAGIC
  )
}

/**
 * Split the column definitions of a `CREATE TABLE` statement into column names, with whether each is an alias of the rowid
 */
function columnsOf(sql: string): { name: string; rowid: boolean }[] {
  const body = sql.slice(sql.indexOf('(') + 1, sql.lastIndexOf(')'))
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < body.length; i++) {
    const char = body[i]
    if (char === '(') {
      depth++
    } else if (char === ')') {
      depth--
    } else if (char === ',' && depth === 0) {
      parts.push(body.slice(start, i))
      start = i + 1
    }
  }
  parts.push(body.slice(start))
  return parts
    .map((part) => part.trim())
    .filter(
      (part) =>
        !/^(?:constraint|primary\s+key|unique|check|foreign\s+key)\b/i.test(
          part,
        ),
    )
    .map((part) => {
      const name =
        /^(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|(\S+))/
          .exec(part)!
          .slice(1)
          .find((group) => group !== undefined) ?? ''
      // an INTEGER PRIMARY KEY column holds the rowid, and the record stores null in its place
      const rowid = /^\S+\s+integer\s+primary\s+key\b/i.test(part)
      return { name, rowid }
    })
}

/**
 * Read the variable-length integer at `offset` of `data`
 */
function varint(
  data: Uint8Array,
  offset: number,
): [value: number, length: number] {
  let value = 0n
  for (let i = 0; i < 8; i++) {
    const byte = data[offset + i]!
    value = (value << 7n) | BigInt(byte & 0x7f)
    if (byte < 0x80) {
      return [Number(BigInt.asIntN(64, value)), i + 1]
    }
  }
  value = (value << 8n) | BigInt(data[offset + 8]!)
  return [Number(BigInt.asIntN(64, value)), 9]
}

/**
 * Open the SQLite database in `bytes`
 *
 * Reads tables only, from the main file. Pages still in a write-ahead log are missing, but a backup file has none
 *
 * @throws Error if `bytes` is no SQLite database we can read
 */
export function openSqlite(bytes: Uint8Array): SqliteFile {
  if (!isSqlite(bytes)) {
    throw new Error('Not a SQLite database')
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const rawPageSize = view.getUint16(16)
  const pageSize = rawPageSize === 1 ? 65536 : rawPageSize
  const usable = pageSize - view.getUint8(20)
  if (view.getUint32(56) !== 1) {
    throw new Error('Only UTF-8 SQLite databases are supported')
  }
  const text = new TextDecoder()

  const pageStart = (page: number) => (page - 1) * pageSize

  /**
   * Get the payload of a cell, following its overflow pages
   */
  function payload(offset: number, size: number): Uint8Array {
    const maxLocal = usable - 35
    if (size <= maxLocal) {
      return bytes.subarray(offset, offset + size)
    }
    const minLocal = Math.floor(((usable - 12) * 32) / 255) - 23
    const spilled = minLocal + ((size - minLocal) % (usable - 4))
    const local = spilled <= maxLocal ? spilled : minLocal
    const out = new Uint8Array(size)
    out.set(bytes.subarray(offset, offset + local))
    let written = local
    let next = view.getUint32(offset + local)
    while (written < size && next !== 0) {
      const start = pageStart(next)
      const chunk = Math.min(usable - 4, size - written)
      out.set(bytes.subarray(start + 4, start + 4 + chunk), written)
      written += chunk
      next = view.getUint32(start)
    }
    return out
  }

  function record(data: Uint8Array): SqliteValue[] {
    const values: SqliteValue[] = []
    const dataView = new DataView(data.buffer, data.byteOffset, data.byteLength)
    const [headerSize, headerLength] = varint(data, 0)
    let headerOffset = headerLength
    let body = headerSize
    while (headerOffset < headerSize) {
      const [type, length] = varint(data, headerOffset)
      headerOffset += length
      if (type === 0) {
        values.push(null)
      } else if (type >= 1 && type <= 6) {
        const size = [1, 2, 3, 4, 6, 8][type - 1]!
        let value = 0n
        for (let i = 0; i < size; i++) {
          value = (value << 8n) | BigInt(data[body + i]!)
        }
        values.push(Number(BigInt.asIntN(size * 8, value)))
        body += size
      } else if (type === 7) {
        values.push(dataView.getFloat64(body))
        body += 8
      } else if (type === 8 || type === 9) {
        values.push(type - 8)
      } else if (type >= 12) {
        const size = Math.floor((type - 12) / 2)
        const content = data.subarray(body, body + size)
        values.push(type % 2 === 0 ? content.slice() : text.decode(content))
        body += size
      } else {
        throw new Error(`Unknown SQLite serial type ${type}`)
      }
    }
    return values
  }

  /**
   * Get every row of the table b-tree rooted at `root`, with its rowid
   */
  function rows(root: number): { rowid: number; values: SqliteValue[] }[] {
    const out: { rowid: number; values: SqliteValue[] }[] = []
    const pages = [root]
    const visited = new Set<number>()
    while (pages.length > 0) {
      const page = pages.pop()!
      // a corrupt file could point a page at itself
      if (visited.has(page)) {
        throw new Error('SQLite b-tree loops')
      }
      visited.add(page)
      const header = page === 1 ? 100 : pageStart(page)
      const base = pageStart(page)
      const type = bytes[header]
      const cells = view.getUint16(header + 3)
      const interior = type === INTERIOR_TABLE
      if (!interior && type !== LEAF_TABLE) {
        throw new Error(`Not a table b-tree page: ${type}`)
      }
      const pointers = header + (interior ? 12 : 8)
      const children: number[] = []
      for (let i = 0; i < cells; i++) {
        let offset = base + view.getUint16(pointers + i * 2)
        if (interior) {
          children.push(view.getUint32(offset))
          continue
        }
        const [size, sizeLength] = varint(bytes, offset)
        offset += sizeLength
        const [rowid, rowidLength] = varint(bytes, offset)
        offset += rowidLength
        out.push({ rowid, values: record(payload(offset, size)) })
      }
      if (interior) {
        children.push(view.getUint32(header + 8))
        // the stack pops the last first, so we push in reverse to keep the rows in rowid order
        pages.push(...children.reverse())
      }
    }
    return out
  }

  const schema = new Map<string, { root: number; sql: string }>()
  for (const { values } of rows(1)) {
    const [type, name, , root, sql] = values
    if (
      type === 'table' &&
      typeof name === 'string' &&
      typeof sql === 'string'
    ) {
      schema.set(name, { root: root as number, sql })
    }
  }

  return {
    has: (name) => schema.has(name),
    table(name) {
      const entry = schema.get(name)
      if (!entry) {
        return null
      }
      const columns = columnsOf(entry.sql)
      return rows(entry.root).map(({ rowid, values }) =>
        Object.fromEntries(
          // a column added after the row was written is missing from its record
          columns.map((column, i) => [
            column.name,
            column.rowid ? rowid : (values[i] ?? null),
          ]),
        ),
      )
    },
  }
}
