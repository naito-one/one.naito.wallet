/**
 * Returns true while the screen is at least as wide as one of Tailwind's breakpoints
 *
 * A media query can't read a `var()`, so we resolve the breakpoint from the root element, where `main.css` exposes it
 */
export default function useBreakpoint(name: 'sm' | 'md' | 'lg') {
  return useMediaQuery(
    () =>
      `(min-width: ${getComputedStyle(document.documentElement).getPropertyValue(`--breakpoint-${name}`)})`,
  )
}
