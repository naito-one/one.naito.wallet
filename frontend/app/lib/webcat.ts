/**
 * Returns true if WEBCAT's browser extension checks the files of this page (docs/living/webcat.md)
 */
export function hasWebcat(): boolean {
  return 'hasWebcat' in globalThis
}
