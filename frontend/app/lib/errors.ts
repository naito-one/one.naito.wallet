import type { ErrorKey } from './shared'

/**
 * An error the user can cause, shown as the translation of `errors.<i18n>`. `message` stays in English for the console
 */
export class TranslatedError extends Error {
  constructor(
    readonly i18n: ErrorKey,
    message: string,
    readonly params: Record<string, string> = {},
  ) {
    super(message)
  }
}

/**
 * A request that never reached the server, or never got an answer
 */
export class NetworkError extends TranslatedError {
  constructor(cause: unknown) {
    super('network', "Couldn't reach the server")
    this.cause = cause
  }
}
