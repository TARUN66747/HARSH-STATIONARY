const mongoose = require('mongoose')
const cartRouter = require('express').Router()
const Product = require('../models/product')
const middleware = require('../utils/middleware')

// Every cart route requires a logged-in user (customer or owner)
cartRouter.use(middleware.userExtractor)

const formatCart = async (user) => {
  await user.populate('cart.product')

  const validEntries = user.cart.filter((item) => item.product !== null)
  const items = validEntries.map((item) => {
    const productJson = item.product.toJSON()
    const lineTotal = Number((productJson.price * item.quantity).toFixed(2))
    return {
      product: productJson,
      quantity: item.quantity,
      lineTotal
    }
  })

  // Clean out any orphaned entries if a product was manually deleted in Atlas
  if (validEntries.length !== user.cart.length) {
    user.cart = validEntries.map((item) => ({
      product: item.product._id,
      quantity: item.quantity
    }))
    await user.save()
  }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)
  const totalPrice = Number(
    items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  )

  return { items, totalItems, totalPrice }
}

// GET /api/cart
cartRouter.get('/', async (request, response, next) => {
  try {
    const cart = await formatCart(request.user)
    return response.json(cart)
  } catch (error) {
    next(error)
  }
})

// POST /api/cart/add  { productId, quantity? }
cartRouter.post('/add', async (request, response, next) => {
  try {
    const { productId, quantity: rawQuantity } = request.body || {}

    if (typeof productId !== 'string' || !mongoose.Types.ObjectId.isValid(productId)) {
      return response.status(400).json({ error: 'invalid productId' })
    }

    const quantity = rawQuantity === undefined ? 1 : Number(rawQuantity)
    if (!Number.isInteger(quantity) || quantity < 1) {
      return response.status(400).json({ error: 'quantity must be a positive integer' })
    }

    const product = await Product.findById(productId)
    if (!product) {
      return response.status(404).json({ error: 'product not found' })
    }

    const user = request.user
    const existingItem = user.cart.find(
      (item) => item.product.toString() === productId
    )

    if (existingItem) {
      existingItem.quantity += quantity
    } else {
      user.cart.push({ product: product._id, quantity })
    }

    await user.save()
    const cart = await formatCart(user)
    return response.status(200).json(cart)
  } catch (error) {
    next(error)
  }
})

// PUT /api/cart/:productId  { quantity } (0 removes the item)
cartRouter.put('/:productId', async (request, response, next) => {
  try {
    const { productId } = request.params
    const rawQuantity = request.body?.quantity

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return response.status(400).json({ error: 'invalid productId' })
    }

    if (rawQuantity === undefined || rawQuantity === null || rawQuantity === '') {
      return response.status(400).json({ error: 'quantity is required' })
    }

    const quantity = Number(rawQuantity)
    if (!Number.isInteger(quantity) || quantity < 0) {
      return response.status(400).json({ error: 'quantity must be a non-negative integer' })
    }

    const user = request.user

    if (quantity === 0) {
      user.cart = user.cart.filter(
        (item) => item.product.toString() !== productId
      )
    } else {
      const existingItem = user.cart.find(
        (item) => item.product.toString() === productId
      )
      if (!existingItem) {
        return response.status(404).json({ error: 'item not found in cart' })
      }
      existingItem.quantity = quantity
    }

    await user.save()
    const cart = await formatCart(user)
    return response.json(cart)
  } catch (error) {
    next(error)
  }
})

// DELETE /api/cart/remove/:productId
cartRouter.delete('/remove/:productId', async (request, response, next) => {
  try {
    const { productId } = request.params

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return response.status(400).json({ error: 'invalid productId' })
    }

    const user = request.user
    user.cart = user.cart.filter(
      (item) => item.product.toString() !== productId
    )

    await user.save()
    const cart = await formatCart(user)
    return response.json(cart)
  } catch (error) {
    next(error)
  }
})

module.exports = cartRouter