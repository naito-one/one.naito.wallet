/**
 * Joins the components of a composite `cipherSuite`, such as a `users` account's or a `wallet_grants` grant's (docs/security-whitepaper.md, Section 4). No registered suite name may contain it
 */
export const SUITE_SEPARATOR = '_'

/**
 * Every suite in `suites`, by the name it is stored under
 *
 * @throws If a name contains `SUITE_SEPARATOR`, which would make a composite name containing it ambiguous
 */
export function registerSuites<T extends { cipherSuite: string }>(
  suites: T[],
): Record<string, T> {
  for (const suite of suites) {
    if (suite.cipherSuite.includes(SUITE_SEPARATOR)) {
      throw new Error(
        `Cipher suite "${suite.cipherSuite}" contains "${SUITE_SEPARATOR}"`,
      )
    }
  }
  return Object.fromEntries(suites.map((suite) => [suite.cipherSuite, suite]))
}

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

export function composeSuite(...components: { cipherSuite: string }[]): string {
  return components
    .map((component) => component.cipherSuite)
    .join(SUITE_SEPARATOR)
}

/**
 * The component names of a composite `cipherSuite`, in the order they were joined
 *
 * @throws If `name` doesn't have exactly `count` components
 */
export function splitSuite(name: string, count: number): string[] {
  const components = name.split(SUITE_SEPARATOR)
  if (components.length !== count) {
    throw new Error(
      `Cipher suite "${name}" has ${components.length} components, expected ${count}`,
    )
  }
  return components
}
