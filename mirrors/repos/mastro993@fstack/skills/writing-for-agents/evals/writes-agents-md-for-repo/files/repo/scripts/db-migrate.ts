import { readdirSync, readFileSync } from 'node:fs'
import { Client } from 'pg'

const client = new Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
for (const file of readdirSync('migrations').sort()) {
  await client.query(readFileSync(`migrations/${file}`, 'utf8'))
}
await client.end()
