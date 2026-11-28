import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { databaseConfig } from "./config.ts";
import * as schema from "./schema.ts";

export const db = drizzle(createClient(databaseConfig()), { schema });
