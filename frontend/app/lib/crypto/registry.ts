/**
 * Separator of the components of a composite `cipherSuite` (docs/security-whitepaper.md, Section 4)
 */
export const SUITE_SEPARATOR = '_'

/**
 * Index `suites` by name
 *
 * @throws Error if a name contains `SUITE_SEPARATOR`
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
 * Get a suite by name
 *
 * @throws Error if the suite isn't supported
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
 * Split a composite `cipherSuite` into its component names
 *
 * @throws Error if `name` doesn't have exactly `count` components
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
