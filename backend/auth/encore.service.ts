import { Service } from 'encore.dev/service'

/**
 * Identifies the caller of every authenticated endpoint
 *
 * The server is assumed curious and only ever holds ciphertext, so this decides whose data is routed to whom rather than guarding any secret
 */
export default new Service('auth')
