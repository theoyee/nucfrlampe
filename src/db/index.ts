// import { drizzle } from "drizzle-orm/node-postgres";
// import { Pool } from "pg";
// import * as schema from "./schema.ts";

// declare global {
//   var _postgresPool: Pool | undefined;
// }

// export function isDatabaseConfigured(): boolean {
//   return Boolean(
//     process.env["SQL_HOST"] &&
//     process.env["SQL_USER"] &&
//     process.env["SQL_PASSWORD"] &&
//     process.env["SQL_DB_NAME"],
//   );
// }

// export const createPool = () => {
//   if (!global._postgresPool) {
//     global._postgresPool = new Pool({
//       host: process.env["SQL_HOST"],
//       user: process.env["SQL_USER"],
//       password: process.env["SQL_PASSWORD"],
//       database: process.env["SQL_DB_NAME"],
//       max: 10,
//       connectionTimeoutMillis: 15000,
//       ssl: true,
//     });

//     global._postgresPool.on("error", (err) => {
//       console.error("Unexpected error on idle SQL pool client:", err);
//     });
//   }
//   return global._postgresPool;
// };

// const pool = createPool();
// export const db = drizzle(pool, { schema });

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.ts";

declare global {
  var _postgresPool: Pool | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(
    process.env.SQL_HOST &&
    process.env.SQL_USER &&
    process.env.SQL_PASSWORD &&
    process.env.SQL_DB_NAME,
  );
}

export function createPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error("Database environment variables are missing");
  }

  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      port: Number(process.env.SQL_PORT || 5432),
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
      ssl: { rejectUnauthorized: false },
      keepAlive: true,
    });

    global._postgresPool.on("error", (err) => {
      console.error("Unexpected PostgreSQL pool error:", err);
    });
  }

  return global._postgresPool;
}

export const pool = createPool();
export const db = drizzle(pool, { schema });
