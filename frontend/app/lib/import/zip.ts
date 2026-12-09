/**
 * Files of a ZIP archive, with their name without their folder. Two folders can hold files of the same name
 */
export type ZipFiles = [name: string, content: Uint8Array][]

/**
 * Fields we read from SheetJS's CFB parse of a ZIP archive
 */
interface Cfb {
  FileIndex: { name: string; type: number; content: Uint8Array | number[] }[]
}

/**
 * Returns true if `bytes` start like a ZIP archive
 */
export function isZip(bytes: Uint8Array): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b
}

/**
 * Read the files of a ZIP archive
 *
 * @throws Error if `bytes` is no ZIP archive SheetJS can read
 */
export async function unzip(bytes: Uint8Array): Promise<ZipFiles> {
  // SheetJS is large, so only the pages that read an archive load it
  const XLSX = await import('xlsx')
  const zip = XLSX.CFB.read(bytes, { type: 'array' }) as Cfb
  return zip.FileIndex.filter((entry) => entry.type === 2).map((entry) => [
    entry.name,
    entry.content instanceof Uint8Array
      ? entry.content
      : Uint8Array.from(entry.content),
  ])
}
