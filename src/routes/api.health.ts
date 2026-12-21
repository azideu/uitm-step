import { createFileRoute } from '@tanstack/react-router'
import { sql } from 'drizzle-orm'
import { getDb } from '../db'

export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: async () => {
        const timestamp = new Date().toISOString()
        try {
          const db = await getDb()
          await db.execute(sql`SELECT 1`)
          return new Response(
            JSON.stringify({ status: 'ok', db: 'connected', timestamp }),
            {
              status: 200,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store',
              },
            },
          )
        } catch {
          return new Response(
            JSON.stringify({ status: 'degraded', db: 'error', timestamp }),
            {
              status: 503,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store',
              },
            },
          )
        }
      },
    },
  },
})
