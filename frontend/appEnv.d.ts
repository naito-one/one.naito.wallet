/**
 * The environment a build targets. `local` covers the dev server and any build made without `--envName`, while `dev` and `prod` match the two deployed environments and the branches they are built from.
 */
export type AppEnv = 'local' | 'dev' | 'prod'

declare global {
  interface ImportMeta {
    /**
     * The environment this build targets, replaced at build time from the `$env` overrides in `nuxt.config.ts`
     *
     * `import.meta.dev` is only ever true under the dev server, so this is what tells a deployed dev build apart from a production one.
     */
    readonly appEnv: AppEnv
  }
}
