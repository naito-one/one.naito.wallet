// the build resolves every import of `zod` to this file (nuxt.config.ts), so Zod is configured before the first schema exists
import { config } from 'zod/v4'

// Zod compiles schemas with `eval`. On the web, the Content-Security-Policy blocks it and reports each try as an error. The native apps have no such policy
config({ jitless: !import.meta.native })

export * from 'zod/v4'
export { default } from 'zod/v4'
