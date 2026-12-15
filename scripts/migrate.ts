/**
 * Run pending SQL migrations from the migrations/ directory.
 * Each file is applied exactly once, tracked in schema_migrations.
 * Files must be named: NNNN_description.sql (e.g. 0001_add_profiles.sql)
 *
 * Requires MIGRATE_DATABASE_URL (superuser) — falls back to DATABASE_URL.
 * The app user lacks DDL privileges so MIGRATE_DATABASE_URL must be set
 * in production deploys.
 *
 * Usage:
 *   MIGRATE_DATABASE_URL=postgresql://bcl_migrate:pw@host/db npm run migrate
 */

import fs from 'fs'
import path from 'path'
import { Client } from 'pg'
import dotenv from 'dotenv'

dotenv.config({ path: path.join(__dirname, '../.env.local') })

const DATABASE_URL = process.env.MIGRATE_DATABASE_URL ?? process.env.DATABASE_URL
if (!DATABASE_URL) {
  console.error('Neither MIGRATE_DATABASE_URL nor DATABASE_URL is set')
  process.exit(1)
}

if (!process.env.MIGRATE_DATABASE_URL) {
  console.warn('Warning: MIGRATE_DATABASE_URL not set — falling back to DATABASE_URL (app user may lack DDL privileges)')
}

async function run() {
  const client = new Client({ connectionString: DATABASE_URL })
  await client.connect()

  // Bootstrap the migrations table
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id        SERIAL PRIMARY KEY,
      filename  TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  const migrationsDir = path.join(__dirname, '../migrations')
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort()

  const { rows } = await client.query<{ filename: string }>(
    'SELECT filename FROM schema_migrations'
  )
  const applied = new Set(rows.map(r => r.filename))

  const pending = files.filter(f => !applied.has(f))

  if (pending.length === 0) {
    console.log('No pending migrations.')
    await client.end()
    return
  }

  for (const file of pending) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
    console.log(`Applying ${file}...`)
    try {
      await client.query('BEGIN')
      await client.query(sql)
      await client.query(
        'INSERT INTO schema_migrations (filename) VALUES ($1)',
        [file]
      )
      await client.query('COMMIT')
      console.log(`  ✓ ${file}`)
    } catch (err) {
      await client.query('ROLLBACK')
      console.error(`  ✗ ${file}: ${err instanceof Error ? err.message : err}`)
      await client.end()
      process.exit(1)
    }
  }

  console.log(`\nApplied ${pending.length} migration(s).`)
  await client.end()
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
