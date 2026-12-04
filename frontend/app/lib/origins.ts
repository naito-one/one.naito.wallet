import type { AppEnv } from '../../appEnv'

export type DeployedEnv = Exclude<AppEnv, 'local'>

/**
 * Where each deployed environment serves the web app and its API
 */
export const baseUrls: Record<DeployedEnv, string> = {
  dev: 'https://dev.wallet.naito.one',
  prod: 'https://wallet.naito.one',
}

/**
 * Get the origin serving the web app and its API. The native apps load their own files, so they use their environment's base URL instead
 */
export function appOrigin(): string {
  return import.meta.native && import.meta.appEnv !== 'local'
    ? baseUrls[import.meta.appEnv]
    : window.location.origin
}
