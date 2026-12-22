import fs from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { Pool } from 'pg'
import { POSTGRES_DDL, seedDatabaseIfEmpty } from './bootstrap'
import * as schema from './schema'

type DbInstance = ReturnType<typeof drizzlePg<typeof schema>>

const globalForDb = globalThis as unknown as {
  __uitmStepDb?: DbInstance
  __uitmStepPool?: Pool
  __uitmStepPglite?: PGlite
  __uitmStepReady?: Promise<void>
}

function createDb(): { db: DbInstance; ready: Promise<void> } {
  if (globalForDb.__uitmStepDb && globalForDb.__uitmStepReady) {
    return { db: globalForDb.__uitmStepDb, ready: globalForDb.__uitmStepReady }
  }

  const databaseUrl = process.env.DATABASE_URL?.trim()

  if (databaseUrl) {
    const useSsl = process.env.DATABASE_SSL === 'true'
    const sslCa = process.env.DATABASE_SSL_CA?.trim()
    const pool =
      globalForDb.__uitmStepPool ??
      new Pool({
        connectionString: databaseUrl,
        ...(useSsl
          ? {
              ssl: {
                rejectUnauthorized:
                  process.env.DATABASE_SSL_ALLOW_INSECURE !== 'true',
                ...(sslCa ? { ca: sslCa } : {}),
              },
            }
          : {}),
      })
    globalForDb.__uitmStepPool = pool
    const db = drizzlePg(pool, { schema })
    globalForDb.__uitmStepDb = db
    const shouldAutoSeed =
      process.env.NODE_ENV !== 'production' ||
      process.env.AUTO_SEED_DEMO_DATA === 'true'
    globalForDb.__uitmStepReady = (async () => {
      await pool.query(POSTGRES_DDL)
      if (shouldAutoSeed) {
        await seedDatabaseIfEmpty(db)
      }
    })()
    return { db, ready: globalForDb.__uitmStepReady }
  }

  const customDir = process.env.PGLITE_DATA_DIR?.trim()
  const dataDir = customDir
    ? path.resolve(customDir)
    : path.resolve(process.cwd(), '.data/pgdata')
  fs.mkdirSync(dataDir, { recursive: true })
  const client = globalForDb.__uitmStepPglite ?? new PGlite(dataDir)
  globalForDb.__uitmStepPglite = client

  const db = drizzlePglite(client, { schema }) as unknown as DbInstance
  globalForDb.__uitmStepDb = db
  globalForDb.__uitmStepReady = (async () => {
    await client.exec(POSTGRES_DDL)
    await seedDatabaseIfEmpty(db)
  })()

  return { db, ready: globalForDb.__uitmStepReady }
}

export async function getDb(): Promise<DbInstance> {
  const { db, ready } = createDb()
  await ready
  return db
}

export { schema }
