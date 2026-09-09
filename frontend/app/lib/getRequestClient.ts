import Client, { Local } from "./client";

/**
 * Returns the Encore request client for either the local or the deployed environment
 *
 * A frontend running locally assumes the backend is local too, otherwise requests go to the origin serving the app
 */
const getRequestClient = () => {
  const isLocal =
    location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const env = isLocal ? Local : window.location.origin;

  return new Client(env);
};

export default getRequestClient;
