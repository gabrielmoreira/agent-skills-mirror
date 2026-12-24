import express from 'express'
import { bookings } from './routes/bookings.js'

export const app = express()
app.use(express.json())
app.use('/bookings', bookings)
app.listen(Number(process.env.PORT ?? 3000))
