import { Service } from 'encore.dev/service'

/**
 * Serves the statically generated frontend on every path no other endpoint claims
 */
export default new Service('spa')
