import { Client } from 'pg'

const client = new Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
await client.query('drop schema public cascade; create schema public')
await client.end()
console.log('reset done')
