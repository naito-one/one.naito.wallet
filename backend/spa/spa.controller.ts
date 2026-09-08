import { api } from "encore.dev/api";

// Using fallback route to serve all files in the ./dist directory under the root path.
export const spa = api.static({
  expose: true,
  path: "/!path",
  dir: "./dist",
  notFound: "./dist/404.html",
});
