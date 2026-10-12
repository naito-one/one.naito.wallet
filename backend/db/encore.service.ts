import { Service } from 'encore.dev/service'

/**
 * The Postgres database accessed through Drizzle, and the LISTEN connection that tells the sync engine about changes
 */
export default new Service('db')
