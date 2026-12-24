const jwt = require('jsonwebtoken')
const config = require('./config')
const User = require('../models/user')

const tokenExtractor = (request, response, next) => {
  const authorization = request.get('authorization')
  if (authorization && authorization.toLowerCase().startsWith('bearer ')) {
    const token = authorization.substring(7).trim()
    request.token = token || null
  } else {
    request.token = null
  }
  next()
}

const userExtractor = async (request, response, next) => {
  if (!request.token) {
    return response.status(401).json({ error: 'token missing' })
  }

  try {
    const decodedToken = jwt.verify(request.token, config.JWT_SECRET)
    if (!decodedToken.id) {
      return response.status(401).json({ error: 'token invalid' })
    }

    const user = await User.findById(decodedToken.id)
    if (!user) {
      return response.status(401).json({ error: 'user no longer exists' })
    }

    request.user = user
    next()
  } catch (error) {
    next(error)
  }
}

const ownerOnly = (request, response, next) => {
  if (!request.user) {
    return response.status(401).json({ error: 'authentication required' })
  }

  if (request.user.role !== 'owner') {
    return response.status(403).json({ error: 'owner access required' })
  }

  next()
}

const unknownEndpoint = (request, response) => {
  response.status(404).json({ error: 'unknown endpoint' })
}

const errorHandler = (error, request, response, next) => {
  console.error(`[${error.name}]`, error.message)

  if (response.headersSent) {
    return next(error)
  }

  if (error.name === 'CastError') {
    return response.status(400).json({ error: 'malformatted id' })
  }

  if (error.name === 'ValidationError') {
    return response.status(400).json({ error: error.message })
  }

  if (error.name === 'MongoServerError' && error.code === 11000) {
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0] || 'field'
    return response.status(400).json({ error: `${field} is already registered` })
  }

  if (error.name === 'JsonWebTokenError') {
    return response.status(401).json({ error: 'token invalid' })
  }

  if (error.name === 'TokenExpiredError') {
    return response.status(401).json({ error: 'token expired' })
  }

  if (error.name === 'MulterError') {
    return response.status(400).json({ error: error.message })
  }
  if (error.status) {
    return response.status(error.status).json({ error: error.message })
  }

  return response.status(500).json({ error: 'internal server error' })
}

module.exports = {
  tokenExtractor,
  userExtractor,
  ownerOnly,
  unknownEndpoint,
  errorHandler
}