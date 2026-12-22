import fs from 'node:fs/promises'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { describe, expect, it } from 'vitest'
import { seedDatabaseIfEmpty } from './bootstrap'
import * as schema from './schema'

const EXPECTED_TABLES = [
  'ban_appeals',
  'feedback',
  'gig_tags',
  'gigs',
  'messages',
  'orders',
  'reports',
  'reviews',
  'sessions',
  'tags',
  'transactions',
  'typing_status',
  'users',
]

describe('drizzle/0000_init.sql', () => {
  it('applies cleanly to a fresh PostgreSQL instance and supports seeding', async () => {
    const sqlPath = path.resolve(process.cwd(), 'drizzle/0000_init.sql')
    const rawSql = await fs.readFile(sqlPath, 'utf8')
    const statements = rawSql
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean)

    expect(statements.length).toBeGreaterThan(10)

    const client = new PGlite()
    try {
      for (const stmt of statements) {
        await client.exec(stmt)
      }

      const tableResult = await client.query<{ tablename: string }>(
        `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename ASC`,
      )
      expect(tableResult.rows.map((r) => r.tablename)).toEqual(EXPECTED_TABLES)

      const db = drizzle(client, { schema })
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const seedResult = await seedDatabaseIfEmpty(db as any)
      expect(seedResult.seeded).toBe(true)
      expect(seedResult.gigs).toBeGreaterThan(0)
    } finally {
      await client.close()
    }
  })
})
