const XLSX = require('xlsx')
const productsRouter = require('express').Router()
const Product = require('../models/product')
const User = require('../models/user')
const middleware = require('../utils/middleware')
const {
  imageUpload,
  excelUpload,
  uploadImageToCloudinary
} = require('../utils/upload')

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const parsePrice = (rawValue) => {
  if (rawValue === undefined || rawValue === null) return null
  const cleaned = String(rawValue).replace(/[₹$,\s]/g, '')
  if (!cleaned) return null
  const parsed = Number(cleaned)
  if (!Number.isFinite(parsed) || parsed < 0) return null
  return parsed
}

const normalizeRow = (row) => {
  const normalized = {}
  for (const [key, value] of Object.entries(row)) {
    const cleanKey = key.trim().toLowerCase().replace(/[\s_-]+/g, '')
    normalized[cleanKey] = value
  }
  return normalized
}

// GET /api/products?type=Notebooks&search=pen (public)
productsRouter.get('/', async (request, response, next) => {
  try {
    const { type, search } = request.query
    const filter = {}

    const trimmedType = typeof type === 'string' ? type.trim() : ''
    if (trimmedType && trimmedType.toLowerCase() !== 'all') {
      filter.type = new RegExp(`^${escapeRegex(trimmedType)}$`, 'i')
    }

    const trimmedSearch = typeof search === 'string' ? search.trim() : ''
    if (trimmedSearch) {
      const searchRegex = new RegExp(escapeRegex(trimmedSearch), 'i')
      filter.$or = [{ name: searchRegex }, { type: searchRegex }]
    }

    const products = await Product.find(filter).sort({ createdAt: -1 })
    response.json(products)
  } catch (error) {
    next(error)
  }
})

// GET /api/products/types (public - powers the Home page category cards)
productsRouter.get('/types', async (request, response, next) => {
  try {
    const typeStats = await Product.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          imageUrl: { $max: '$imageUrl' }
        }
      },
      {
        $project: {
          _id: 0,
          type: '$_id',
          count: 1,
          imageUrl: 1
        }
      },
      { $sort: { type: 1 } }
    ])

    response.json(
      typeStats.map((item) => ({
        type: item.type,
        count: item.count,
        imageUrl: item.imageUrl || ''
      }))
    )
  } catch (error) {
    next(error)
  }
})

// GET /api/products/template (downloads a ready-to-use .xlsx template)
productsRouter.get('/template', (request, response) => {
  const sampleRows = [
    {
      name: 'Classmate Notebook 172 Pages',
      type: 'Notebooks',
      price: 55,
      imageUrl: ''
    },
    {
      name: 'Reynolds Trimax Blue Pen',
      type: 'Pens',
      price: 60,
      imageUrl: ''
    }
  ]

  const workbook = XLSX.utils.book_new()
  const worksheet = XLSX.utils.json_to_sheet(sampleRows)
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Products')

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })

  response.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  )
  response.setHeader(
    'Content-Disposition',
    'attachment; filename="harsh-stationary-products-template.xlsx"'
  )
  response.send(buffer)
})

// GET /api/products/:id (public - keep below /types and /template)
productsRouter.get('/:id', async (request, response, next) => {
  try {
    const product = await Product.findById(request.params.id)
    if (!product) {
      return response.status(404).json({ error: 'product not found' })
    }
    response.json(product)
  } catch (error) {
    next(error)
  }
})

// POST /api/products (owner only - supports multipart image upload or JSON)
productsRouter.post(
  '/',
  middleware.userExtractor,
  middleware.ownerOnly,
  imageUpload.single('image'),
  async (request, response, next) => {
    try {
      const body = request.body || {}
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      const type = typeof body.type === 'string' ? body.type.trim() : ''
      const price = parsePrice(body.price)

      if (!name) {
        return response.status(400).json({ error: 'product name is required' })
      }
      if (!type) {
        return response.status(400).json({ error: 'product type is required' })
      }
      if (price === null) {
        return response.status(400).json({ error: 'price must be a valid non-negative number' })
      }

      let imageUrl = ''
      if (request.file) {
        imageUrl = await uploadImageToCloudinary(request.file.buffer)
      } else if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
        const candidateUrl = body.imageUrl.trim()
        if (!isValidHttpUrl(candidateUrl)) {
          return response.status(400).json({ error: 'imageUrl must start with http:// or https://' })
        }
        imageUrl = candidateUrl
      }

      const product = new Product({
        name,
        type,
        price,
        imageUrl
      })

      const savedProduct = await product.save()
      return response.status(201).json(savedProduct)
    } catch (error) {
      next(error)
    }
  }
)

// POST /api/products/bulk (owner only - Excel/CSV upload)
productsRouter.post(
  '/bulk',
  middleware.userExtractor,
  middleware.ownerOnly,
  excelUpload.single('file'),
  async (request, response, next) => {
    try {
      if (!request.file) {
        return response.status(400).json({ error: 'Excel or CSV file is required' })
      }

      let workbook
      try {
        workbook = XLSX.read(request.file.buffer, { type: 'buffer' })
      } catch {
        return response.status(400).json({ error: 'unable to read spreadsheet file' })
      }

      const firstSheetName = workbook.SheetNames[0]
      if (!firstSheetName) {
        return response.status(400).json({ error: 'spreadsheet has no sheets' })
      }

      const worksheet = workbook.Sheets[firstSheetName]
      const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' })

      if (rawRows.length === 0) {
        return response.status(400).json({ error: 'spreadsheet is empty' })
      }

      const validProducts = []
      const errors = []

      rawRows.forEach((rawRow, index) => {
        const rowNumber = index + 2 // Row 1 is the header row
        const row = normalizeRow(rawRow)

        const name = String(row.name ?? row.productname ?? '').trim()
        const type = String(row.type ?? row.producttype ?? row.category ?? '').trim()
        const rawPrice = row.price
        const rawImageUrl = String(row.imageurl ?? row.image ?? '').trim()

        const isRowBlank =
          !name &&
          !type &&
          String(rawPrice ?? '').trim() === '' &&
          !rawImageUrl

        if (isRowBlank) return

        const price = parsePrice(rawPrice)

        if (!name) {
          errors.push(`Row ${rowNumber}: product name is missing`)
          return
        }
        if (!type) {
          errors.push(`Row ${rowNumber}: product type is missing`)
          return
        }
        if (price === null) {
          errors.push(`Row ${rowNumber}: invalid price "${rawPrice}"`)
          return
        }
        if (rawImageUrl && !isValidHttpUrl(rawImageUrl)) {
          errors.push(`Row ${rowNumber}: invalid imageUrl "${rawImageUrl}"`)
          return
        }

        validProducts.push({
          name,
          type,
          price,
          imageUrl: rawImageUrl
        })
      })

      if (validProducts.length === 0) {
        return response.status(400).json({
          error: 'no valid products found in file',
          errors
        })
      }

      const insertedProducts = await Product.insertMany(validProducts)

      return response.status(201).json({
        insertedCount: insertedProducts.length,
        skippedCount: errors.length,
        errors,
        products: insertedProducts
      })
    } catch (error) {
      next(error)
    }
  }
)

// PUT /api/products/:id (owner only - edit product details or replace image)
productsRouter.put(
  '/:id',
  middleware.userExtractor,
  middleware.ownerOnly,
  imageUpload.single('image'),
  async (request, response, next) => {
    try {
      const product = await Product.findById(request.params.id)
      if (!product) {
        return response.status(404).json({ error: 'product not found' })
      }

      const body = request.body || {}

      if (body.name !== undefined) {
        const name = typeof body.name === 'string' ? body.name.trim() : ''
        if (!name) {
          return response.status(400).json({ error: 'product name cannot be empty' })
        }
        product.name = name
      }

      if (body.type !== undefined) {
        const type = typeof body.type === 'string' ? body.type.trim() : ''
        if (!type) {
          return response.status(400).json({ error: 'product type cannot be empty' })
        }
        product.type = type
      }

      if (body.price !== undefined) {
        const price = parsePrice(body.price)
        if (price === null) {
          return response.status(400).json({ error: 'price must be a valid non-negative number' })
        }
        product.price = price
      }

      if (request.file) {
        product.imageUrl = await uploadImageToCloudinary(request.file.buffer)
      } else if (body.imageUrl !== undefined) {
        const candidateUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : ''
        if (candidateUrl && !isValidHttpUrl(candidateUrl)) {
          return response.status(400).json({ error: 'imageUrl must start with http:// or https://' })
        }
        product.imageUrl = candidateUrl
      }

      const updatedProduct = await product.save()
      return response.json(updatedProduct)
    } catch (error) {
      next(error)
    }
  }
)

// DELETE /api/products/:id (owner only - also removes item from all user carts)
productsRouter.delete(
  '/:id',
  middleware.userExtractor,
  middleware.ownerOnly,
  async (request, response, next) => {
    try {
      const deletedProduct = await Product.findByIdAndDelete(request.params.id)
      if (!deletedProduct) {
        return response.status(404).json({ error: 'product not found' })
      }

      await User.updateMany(
        {},
        { $pull: { cart: { product: deletedProduct._id } } }
      )

      return response.status(204).end()
    } catch (error) {
      next(error)
    }
  }
)

module.exports = productsRouter