import { defineConfig } from "drizzle-kit";

export const dbFolder = "app/db";

export default defineConfig({
  out: `${dbFolder}/migrations`,
  schema: `${dbFolder}/schema.ts`,
  dialect: "postgresql",
});
