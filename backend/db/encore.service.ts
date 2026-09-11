import { Service } from 'encore.dev/service'

/**
 * The Postgres database, through Drizzle, and the LISTEN connection that notifies the sync engine of changes
 */
export default new Service('db')
