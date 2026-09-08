import { Service } from "encore.dev/service";

/**
 * Auth service responsible for identifying users
 * 
 * Since the service is E2EE and the server is assumed curious, the role of the auth is more to filter the data the user is interested in and less providing security. It nontheless acts similarly to an auth layer in a regular app.
 */
export default new Service("auth");
