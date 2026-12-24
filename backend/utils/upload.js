const path = require('path')
const multer = require('multer')
const cloudinary = require('cloudinary').v2
const config = require('./config')

cloudinary.config({
  cloud_name: config.CLOUDINARY_CLOUD_NAME,
  api_key: config.CLOUDINARY_API_KEY,
  api_secret: config.CLOUDINARY_API_SECRET
})

// Keep uploaded files in RAM instead of writing temp files to disk
const storage = multer.memoryStorage()

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

const imageUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB (under Cloudinary's 10 MB free-plan limit)
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      cb(null, true)
    } else {
      const error = new Error('Only JPEG, PNG, WEBP, or GIF images are allowed')
      error.status = 400
      cb(error, false)
    }
  }
})

const ALLOWED_EXCEL_EXTENSIONS = ['.xlsx', '.xls', '.csv']

const excelUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    if (ALLOWED_EXCEL_EXTENSIONS.includes(ext)) {
      cb(null, true)
    } else {
      const error = new Error('Only .xlsx, .xls, or .csv files are allowed')
      error.status = 400
      cb(error, false)
    }
  }
})

const uploadImageToCloudinary = (fileBuffer, folder = 'harsh-stationary') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image'
      },
      (error, result) => {
        if (error) {
          return reject(error)
        }
        resolve(result.secure_url)
      }
    )

    uploadStream.end(fileBuffer)
  })
}

module.exports = {
  imageUpload,
  excelUpload,
  uploadImageToCloudinary
}