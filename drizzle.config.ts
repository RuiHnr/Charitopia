import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { databaseConfig } from "./src/lib/db/config.ts";

// drizzle-kit doesn't read .env.local itself; load it so `db:push` hits the same DB as `db:seed`.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  dialect: "turso",
  dbCredentials: databaseConfig(),
});
