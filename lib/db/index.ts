import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { againPool?: Pool }

export const pool =
  globalForDb.againPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 20_000,
  })

if (process.env.NODE_ENV !== 'production') {
  globalForDb.againPool = pool
}

export const db = drizzle(pool, { schema })
