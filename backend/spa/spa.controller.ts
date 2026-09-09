import { api } from "encore.dev/api";

// fallback route serving the generated frontend from ./dist under the root path
export const spa = api.static({
  expose: true,
  path: "/!path",
  dir: "./dist",
  notFound: "./dist/404.html",
});
