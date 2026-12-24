const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const authRouter = require('express').Router()
const User = require('../models/user')
const config = require('../utils/config')
const middleware = require('../utils/middleware')

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^\+?\d{10,15}$/

const normalizeEmail = (value) => {
  if (value === null || value === undefined) return undefined
  const cleaned = String(value).trim().toLowerCase()
  return cleaned || undefined
}

const normalizePhone = (value) => {
  if (value === null || value === undefined) return undefined
  const cleaned = String(value).replace(/[\s\-()]/g, '')
  return cleaned || undefined
}

const signToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role
    },
    config.JWT_SECRET,
    { expiresIn: '7d' }
  )
}

// POST /api/auth/signup
authRouter.post('/signup', async (request, response, next) => {
  try {
    const { name, email, phone, password } = request.body || {}

    if (typeof name !== 'string' || !name.trim()) {
      return response.status(400).json({ error: 'name is required' })
    }

    if (typeof password !== 'string' || password.length < 6) {
      return response.status(400).json({ error: 'password must be at least 6 characters' })
    }

    const normalizedEmail = normalizeEmail(email)
    const normalizedPhone = normalizePhone(phone)

    if (!normalizedEmail && !normalizedPhone) {
      return response.status(400).json({ error: 'either email or phone number is required' })
    }

    if (normalizedEmail && !EMAIL_REGEX.test(normalizedEmail)) {
      return response.status(400).json({ error: 'invalid email format' })
    }

    if (normalizedPhone && !PHONE_REGEX.test(normalizedPhone)) {
      return response.status(400).json({ error: 'invalid phone number format' })
    }

    if (normalizedEmail) {
      const existingEmail = await User.findOne({ email: normalizedEmail })
      if (existingEmail) {
        return response.status(400).json({ error: 'email is already registered' })
      }
    }

    if (normalizedPhone) {
      const existingPhone = await User.findOne({ phone: normalizedPhone })
      if (existingPhone) {
        return response.status(400).json({ error: 'phone is already registered' })
      }
    }

    const saltRounds = 10
    const passwordHash = await bcrypt.hash(password, saltRounds)

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash,
      role: 'customer' // Hardcoded so nobody can self-assign 'owner'
    })

    const savedUser = await user.save()
    const token = signToken(savedUser)

    return response.status(201).json({
      token,
      user: savedUser
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/login
authRouter.post('/login', async (request, response, next) => {
  try {
    const { identifier, email, phone, password } = request.body || {}

    if (typeof password !== 'string' || !password) {
      return response.status(400).json({ error: 'password is required' })
    }

    let lookupEmail
    let lookupPhone

    if (identifier !== undefined && identifier !== null && String(identifier).trim() !== '') {
      const trimmed = String(identifier).trim()
      if (trimmed.includes('@')) {
        lookupEmail = normalizeEmail(trimmed)
      } else {
        lookupPhone = normalizePhone(trimmed)
      }
    } else {
      lookupEmail = normalizeEmail(email)
      lookupPhone = normalizePhone(phone)
    }

    if (!lookupEmail && !lookupPhone) {
      return response.status(400).json({ error: 'email or phone number is required' })
    }

    let user = null
    if (lookupEmail) {
      user = await User.findOne({ email: lookupEmail })
    } else if (lookupPhone) {
      user = await User.findOne({ phone: lookupPhone })
    }

    const passwordCorrect = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false

    if (!user || !passwordCorrect) {
      return response.status(401).json({ error: 'invalid credentials' })
    }

    const token = signToken(user)

    return response.status(200).json({
      token,
      user
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/auth/me (restore & verify active session)
authRouter.get('/me', middleware.userExtractor, (request, response) => {
  response.json(request.user)
})

module.exports = authRouter