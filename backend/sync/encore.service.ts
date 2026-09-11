import { Service } from 'encore.dev/service'

/**
 * Realtime synchronisation of every registered table between Postgres and connected clients, over one WebSocket per table and domain
 */
export default new Service('sync')
