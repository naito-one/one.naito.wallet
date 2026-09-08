import { Service } from "encore.dev/service";

/**
 * PostgreSQL database service wrapped with Drizzle ORM and pg-listen
 */
export default new Service("db");
