/**
 * Looks up a suite by the name it was stored under and throws if the name isn't registered: either it never was, or it was removed once nothing needed it any more (docs/decisions.md, "Crypto-agility is carried in the data, not just the code")
 */
export function resolveSuite<T>(
  suites: Record<string, T>,
  name: string,
  kind: string,
): T {
  const suite = suites[name]
  if (!suite) {
    throw new Error(`Unsupported ${kind} cipher suite "${name}"`)
  }
  return suite
}
