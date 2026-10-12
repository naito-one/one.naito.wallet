import { Service } from 'encore.dev/service'

/**
 * Identifies the caller of every authenticated endpoint
 *
 * The server only holds ciphertext. Authentication decides which user receives which data, but it doesn't protect any secret
 */
export default new Service('auth')
