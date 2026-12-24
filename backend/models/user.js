const mongoose = require('mongoose')

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1
    }
  },
  { _id: false }
)

// Converts null, undefined, or empty strings to undefined so sparse unique indexes work safely
const normalizeOptionalString = (value, lowercase = false) => {
  if (value === null || value === undefined) return undefined
  const cleaned = String(value).trim()
  if (!cleaned) return undefined
  return lowercase ? cleaned.toLowerCase() : cleaned
}

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      set: (v) => normalizeOptionalString(v, true)
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      set: (v) => normalizeOptionalString(v)
    },
    passwordHash: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ['customer', 'owner'],
      default: 'customer'
    },
    cart: {
      type: [cartItemSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
)

userSchema.pre('validate', async function () {
  if (!this.email && !this.phone) {
    this.invalidate('email', 'Either email or phone number is required')
  }
})

userSchema.set('toJSON', {
  transform: (document, returnedObject) => {
    returnedObject.id = returnedObject._id.toString()
    delete returnedObject._id
    delete returnedObject.__v
    delete returnedObject.passwordHash
  }
})

module.exports = mongoose.model('User', userSchema)