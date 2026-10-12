/**
 * The environment a build targets. `local` is the dev server and any build without `--envName`. `dev` and `prod` are the deployed environments
 */
export type AppEnv = 'local' | 'dev' | 'prod'

declare global {
  interface ImportMeta {
    /**
     * The environment this build targets, replaced at build time from the `$env` overrides in `nuxt.config.ts`
     *
     * `import.meta.dev` is only true under the dev server, so use this to tell a deployed dev build from production
     */
    readonly appEnv: AppEnv
  }
}
