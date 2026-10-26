import { Service } from 'encore.dev/service'
import './cleanup.timer'

/**
 * Periodic hard deletion of the rows no client can bring back, such as the contents of a wallet deleted long ago, and of expired sessions
 */
export default new Service('cleanup')
