// One place for the DB connection settings, shared by the app, the seed script and drizzle-kit.
// A function, so callers that load .env.local first (drizzle.config.ts) see those values.
export function databaseConfig() {
  return {
    url: process.env.DATABASE_URL || "file:local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  };
}
