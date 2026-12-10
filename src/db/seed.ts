import { seedDatabaseIfEmpty } from './bootstrap'
import { getDb } from './index'

async function main() {
  const force = process.argv.includes('--force')
  const db = await getDb()
  const result = await seedDatabaseIfEmpty(db, { force })
  console.log('[uitm-step db:seed]', JSON.stringify(result))
  process.exit(0)
}

main().catch((err) => {
  console.error('[uitm-step db:seed] failed:', err)
  process.exit(1)
})
