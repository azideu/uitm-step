import { PGlite } from '@electric-sql/pglite'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { POSTGRES_DDL, seedDatabaseIfEmpty } from '../db/bootstrap'
import * as schema from '../db/schema'

type ValidatorLike =
  | { parse: (input: unknown) => unknown }
  | ((input: unknown) => unknown)

/**
 * Lightweight in-process mock for `@tanstack/react-start`'s `createServerFn`.
 * Runs the registered Zod schema or validator function, then invokes `.handler({ data })`.
 */
export function mockCreateServerFn() {
  let validatorFn: ValidatorLike | null = null

  const builder = {
    validator(v: ValidatorLike) {
      validatorFn = v
      return builder
    },
    handler<TResult>(fn: (ctx: { data: unknown }) => Promise<TResult> | TResult) {
      return async (input?: { data?: unknown }): Promise<TResult> => {
        const raw = input?.data
        const validated = validatorFn
          ? typeof validatorFn === 'function'
            ? validatorFn(raw)
            : validatorFn.parse(raw)
          : raw
        return fn({ data: validated })
      }
    },
  }

  return builder
}

/**
 * In-memory cookie jar used to mock `@tanstack/react-start/server` cookie helpers.
 */
export function createCookieJar() {
  const store = new Map<string, string>()
  return {
    getCookie: (name: string) => store.get(name),
    setCookie: (name: string, value: string) => {
      store.set(name, value)
    },
    deleteCookie: (name: string) => {
      store.delete(name)
    },
    clear: () => {
      store.clear()
    },
    raw: store,
  }
}

/**
 * Spins up an isolated in-memory PostgreSQL database via PGlite with full schema DDL
 * and optional seed data. Never touches `.data/pgdata` on disk.
 */
export async function createInMemoryTestDb(options?: { seed?: boolean }) {
  const client = new PGlite()
  await client.exec(POSTGRES_DDL)
  const db = drizzlePglite(client, { schema })
  if (options?.seed) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await seedDatabaseIfEmpty(db as any)
  }
  return {
    db,
    client,
    close: async () => {
      await client.close()
    },
  }
}
