const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
const config = require('./utils/config')
const middleware = require('./utils/middleware')
const authRouter = require('./controllers/auth')
const productsRouter = require('./controllers/products')
const cartRouter = require('./controllers/cart')

const app = express()

mongoose.set('strictQuery', false)

console.log('Connecting to MongoDB...')
mongoose.connect(config.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB Atlas')
  })
  .catch((error) => {
    console.error('Error connecting to MongoDB:', error.message)
  })

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  : null

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || !allowedOrigins || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      const corsError = new Error('Not allowed by CORS')
      corsError.status = 403
      return callback(corsError)
    }
  })
)
app.use(express.json())
app.use(middleware.tokenExtractor)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Harsh Stationary API is running' })
})

app.use('/api/auth', authRouter)
app.use('/api/products', productsRouter)
app.use('/api/cart', cartRouter)

app.use(middleware.unknownEndpoint)
app.use(middleware.errorHandler)

module.exports = app