import { Service } from 'encore.dev/service'

/**
 * Logging in and out, through session tokens a client presents as `Authorization: Bearer <token>`
 *
 * A token is stored only as its hash, and expires once it goes unused for long enough
 */
export default new Service('sessions')
