import { Router } from 'express'
import { Pool } from 'pg'
import { berthDay } from '../../lib/dates.js'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

export const bookings = Router()

bookings.get('/', async (_req, res) => {
  const { rows } = await pool.query('select * from bookings order by arrives_at')
  res.json(rows.map((row) => ({ ...row, day: berthDay(row.arrives_at) })))
})
