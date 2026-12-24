import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  Save,
  Upload,
  X
} from 'lucide-react'
import productService from '../services/productService'
import { getApiErrorMessage } from '../services/api'

const DEFAULT_TYPES = [
  'Notebooks',
  'Pens',
  'Pencils',
  'Markers & Highlighters',
  'Art Supplies',
  'Files & Folders',
  'Geometry & Math Tools',
  'Paper & Sticky Notes',
  'Adhesives & Tapes',
  'Desk Organizers',
  'Calculators',
  'School Bags & Cases'
]

const CUSTOM_TYPE_VALUE = '__custom__'
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ALLOWED_EXCEL_EXTENSIONS = ['.xlsx', '.xls', '.csv']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB

const buildTypeOptions = (existingTypes = [], initialType = '') => {
  const seen = new Set()
  const options = []

  const add = (value) => {
    const cleaned = String(value || '').trim()
    if (!cleaned) return
    const key = cleaned.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    options.push(cleaned)
  }

  DEFAULT_TYPES.forEach(add)
  if (initialType) add(initialType)
  existingTypes.forEach(add)

  return options
}

function SingleProductForm({ initialProduct, existingTypes, isEditMode }) {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const typeOptions = buildTypeOptions(existingTypes, initialProduct?.type)
  const initialCanonicalType = initialProduct?.type
    ? DEFAULT_TYPES.find(
        (t) => t.toLowerCase() === initialProduct.type.trim().toLowerCase()
      ) || initialProduct.type.trim()
    : ''

  const [name, setName] = useState(initialProduct?.name || '')
  const [selectedType, setSelectedType] = useState(initialCanonicalType)
  const [customType, setCustomType] = useState('')
  const [price, setPrice] = useState(
    initialProduct?.price !== undefined ? String(initialProduct.price) : ''
  )
  const [imageUrl, setImageUrl] = useState(initialProduct?.imageUrl || '')
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [urlPreviewFailed, setUrlPreviewFailed] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [savedProduct, setSavedProduct] = useState(null)

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const activePreview = previewUrl || (!urlPreviewFailed ? imageUrl.trim() : '')

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null
    if (!file) {
      setImageFile(null)
      setPreviewUrl('')
      return
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Only JPEG, PNG, WEBP, or GIF images are allowed.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Image size must be 5 MB or smaller.')
      event.target.value = ''
      return
    }

    setError('')
    setImageFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const clearSelectedFile = () => {
    setImageFile(null)
    setPreviewUrl('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSavedProduct(null)

    const cleanedName = name.trim()
    const resolvedType =
      selectedType === CUSTOM_TYPE_VALUE ? customType.trim() : selectedType.trim()
    const cleanedPrice = price.trim()
    const numericPrice = Number(cleanedPrice)
    const cleanedImageUrl = imageUrl.trim()

    if (!cleanedName) {
      setError('Product name is required.')
      return
    }
    if (!resolvedType) {
      setError('Please select or enter a product type.')
      return
    }
    if (cleanedPrice === '' || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('Price must be a valid non-negative number.')
      return
    }
    if (
      !imageFile &&
      cleanedImageUrl &&
      !/^https?:\/\//i.test(cleanedImageUrl)
    ) {
      setError('Image URL must start with http:// or https://')
      return
    }

    const formData = new FormData()
    formData.append('name', cleanedName)
    formData.append('type', resolvedType)
    formData.append('price', String(numericPrice))

    if (imageFile) {
      formData.append('image', imageFile)
    } else if (isEditMode || cleanedImageUrl) {
      formData.append('imageUrl', cleanedImageUrl)
    }

    setSubmitting(true)
    try {
      if (isEditMode) {
        const updated = await productService.updateProduct(initialProduct.id, formData)
        navigate(`/category/${encodeURIComponent(updated.type)}`)
      } else {
        const created = await productService.createProduct(formData)
        setSavedProduct(created)
        setName('')
        setSelectedType(resolvedType)
        setCustomType('')
        setPrice('')
        setImageUrl('')
        setUrlPreviewFailed(false)
        clearSelectedFile()
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          isEditMode ? 'Could not update product.' : 'Could not add product.'
        )
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5"
    >
      {error && (
        <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {savedProduct && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-3 text-sm">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <div>
              <p className="font-semibold">Added &quot;{savedProduct.name}&quot;</p>
              <p className="text-xs font-mono text-emerald-700 mt-0.5">
                Auto ID: {savedProduct.id}
              </p>
            </div>
          </div>
          <Link
            to={`/category/${encodeURIComponent(savedProduct.type)}`}
            className="shrink-0 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg transition-colors text-center"
          >
            View in {savedProduct.type}
          </Link>
        </div>
      )}

      {/* Product Name */}
      <div className="space-y-1.5">
        <label
          htmlFor="product-name"
          className="block text-sm font-medium text-slate-700"
        >
          Product Name <span className="text-red-500">*</span>
        </label>
        <input
          id="product-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Classmate Pulse Notebook 300 Pages"
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
        />
      </div>

      {/* Product Type Dropdown + Price */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="product-type"
            className="block text-sm font-medium text-slate-700"
          >
            Product Type <span className="text-red-500">*</span>
          </label>
          <select
            id="product-type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
          >
            <option value="">Select a category...</option>
            {typeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
            <option value={CUSTOM_TYPE_VALUE}>+ Add new custom type...</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="product-price"
            className="block text-sm font-medium text-slate-700"
          >
            Price (₹) <span className="text-red-500">*</span>
          </label>
          <input
            id="product-price"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g., 55"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
          />
        </div>
      </div>

      {/* Custom Type Input */}
      {selectedType === CUSTOM_TYPE_VALUE && (
        <div className="space-y-1.5">
          <label
            htmlFor="product-custom-type"
            className="block text-sm font-medium text-slate-700"
          >
            New Category Name <span className="text-red-500">*</span>
          </label>
          <input
            id="product-custom-type"
            type="text"
            value={customType}
            onChange={(e) => setCustomType(e.target.value)}
            placeholder="e.g., Printing Paper"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
          />
        </div>
      )}

      {/* Image Upload or URL */}
      <div className="space-y-3 pt-1">
        <span className="block text-sm font-medium text-slate-700">
          Product Image <span className="text-slate-400 font-normal">(optional, uploaded to Cloudinary)</span>
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
          {/* Preview Box */}
          <div className="aspect-square rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center p-2 overflow-hidden">
            {activePreview ? (
              <img
                src={activePreview}
                alt="Product preview"
                onError={() => {
                  if (!previewUrl) setUrlPreviewFailed(true)
                }}
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <div className="text-center text-slate-400 space-y-1">
                <Package className="w-8 h-8 mx-auto" />
                <p className="text-[11px]">No image</p>
              </div>
            )}
          </div>

          <div className="sm:col-span-2 space-y-3">
            {/* File Input */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4" />
                <span>{imageFile ? 'Change Image' : 'Upload Photo'}</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {imageFile && (
                <button
                  type="button"
                  onClick={clearSelectedFile}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 px-2 py-1.5 rounded-lg hover:bg-red-50 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="max-w-[160px] truncate">{imageFile.name}</span>
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500">
              JPEG, PNG, WEBP, or GIF up to 5 MB.
            </p>

            {/* Direct URL Fallback */}
            <div className="space-y-1">
              <label
                htmlFor="product-image-url"
                className="block text-xs font-medium text-slate-600"
              >
                Or paste an image URL
              </label>
              <input
                id="product-image-url"
                type="url"
                value={imageUrl}
                disabled={Boolean(imageFile)}
                onChange={(e) => {
                  setImageUrl(e.target.value)
                  setUrlPreviewFailed(false)
                }}
                placeholder="https://example.com/product.jpg"
                className="w-full rounded-lg border border-slate-300 disabled:bg-slate-100 disabled:text-slate-400 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:bg-amber-300 text-slate-900 font-semibold text-sm px-6 py-2.5 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isEditMode ? (
            <Save className="w-4 h-4" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          <span>
            {submitting
              ? isEditMode
                ? 'Saving changes...'
                : 'Adding product...'
              : isEditMode
                ? 'Save Changes'
                : 'Add Product'}
          </span>
        </button>

        <Link
          to={
            isEditMode
              ? `/category/${encodeURIComponent(initialProduct.type)}`
              : '/'
          }
          className="inline-flex items-center justify-center border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors"
        >
          Cancel
        </Link>
      </div>
    </form>
  )
}

function BulkUploadPanel() {
  const fileInputRef = useRef(null)

  const [selectedFile, setSelectedFile] = useState(null)
  const [downloading, setDownloading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const handleDownloadTemplate = async () => {
    setError('')
    setDownloading(true)
    try {
      await productService.downloadTemplate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not download sample template.'))
    } finally {
      setDownloading(false)
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null
    setResult(null)

    if (!file) {
      setSelectedFile(null)
      return
    }

    const lowerName = file.name.toLowerCase()
    const hasValidExt = ALLOWED_EXCEL_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    )

    if (!hasValidExt) {
      setError('Please choose an .xlsx, .xls, or .csv spreadsheet file.')
      setSelectedFile(null)
      event.target.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Spreadsheet file must be 5 MB or smaller.')
      setSelectedFile(null)
      event.target.value = ''
      return
    }

    setError('')
    setSelectedFile(file)
  }

  const handleUpload = async (event) => {
    event.preventDefault()
    if (!selectedFile) {
      setError('Please select an Excel or CSV file first.')
      return
    }

    setError('')
    setResult(null)
    setUploading(true)
    try {
      const response = await productService.bulkUpload(selectedFile)
      setResult(response)
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Bulk upload failed.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Instructions + Sample Template */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900">
            Required Spreadsheet Columns
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Include columns <code className="bg-slate-200 px-1.5 py-0.5 rounded text-xs">name</code>,{' '}
            <code className="bg-slate-200 px-1.5 py-0.5 rounded text-xs">type</code>,{' '}
            <code className="bg-slate-200 px-1.5 py-0.5 rounded text-xs">price</code>, and optional{' '}
            <code className="bg-slate-200 px-1.5 py-0.5 rounded text-xs">imageUrl</code>.
            IDs are generated automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          disabled={downloading}
          className="shrink-0 inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-500 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {downloading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>{downloading ? 'Downloading...' : 'Sample Template (.xlsx)'}</span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-3 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Successfully imported <strong>{result.insertedCount}</strong>{' '}
                {result.insertedCount === 1 ? 'product' : 'products'}
                {result.skippedCount > 0 && ` (${result.skippedCount} skipped)`}.
              </span>
            </div>
            <Link
              to="/"
              className="shrink-0 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg transition-colors text-center"
            >
              View Categories
            </Link>
          </div>

          {Array.isArray(result.errors) && result.errors.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-1.5">
              <p className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                Skipped Rows
              </p>
              <ul className="list-disc list-inside text-xs text-amber-800 space-y-1 max-h-40 overflow-y-auto">
                {result.errors.map((message, idx) => (
                  <li key={`${idx}-${message}`}>{message}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleUpload} className="space-y-5">
        <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-slate-300 hover:border-amber-400 bg-slate-50 rounded-xl p-8 text-center cursor-pointer transition-colors">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {selectedFile
                ? selectedFile.name
                : 'Click to select an Excel (.xlsx / .xls) or CSV file'}
            </p>
            <p className="text-xs text-slate-500">
              {selectedFile
                ? `${(selectedFile.size / 1024).toFixed(1)} KB ready to import`
                : 'Maximum file size: 5 MB'}
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-200 disabled:text-slate-500 text-slate-900 font-semibold text-sm px-6 py-2.5 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{uploading ? 'Importing products...' : 'Upload & Import'}</span>
          </button>

          {selectedFile && !uploading && (
            <button
              type="button"
              onClick={() => {
                setSelectedFile(null)
                if (fileInputRef.current) fileInputRef.current.value = ''
              }}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2 cursor-pointer"
            >
              Clear selection
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

function AddProductPage() {
  const { id } = useParams()
  const isEditMode = Boolean(id)

  const [activeTab, setActiveTab] = useState('single')
  const [existingTypes, setExistingTypes] = useState([])
  const [productState, setProductState] = useState({
    resolvedId: '',
    product: null,
    error: ''
  })

  useEffect(() => {
    let active = true
    productService
      .getTypes()
      .then((data) => {
        if (!active) return
        setExistingTypes(data.map((item) => item.type))
      })
      .catch(() => {
        // Fallback smoothly to DEFAULT_TYPES if type lookup fails
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!isEditMode) return

    let active = true
    productService
      .getProductById(id)
      .then((data) => {
        if (!active) return
        setProductState({
          resolvedId: id,
          product: data,
          error: ''
        })
      })
      .catch((err) => {
        if (!active) return
        setProductState({
          resolvedId: id,
          product: null,
          error: getApiErrorMessage(err, 'Could not load product details.')
        })
      })

    return () => {
      active = false
    }
  }, [isEditMode, id])

  const loadingProduct = isEditMode && productState.resolvedId !== id
  const loadedProduct =
    isEditMode && productState.resolvedId === id ? productState.product : null
  const loadError =
    isEditMode && productState.resolvedId === id ? productState.error : ''

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalog</span>
        </Link>

        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {isEditMode ? 'Edit Product' : 'Add Products'}
        </h1>
        <p className="text-sm text-slate-600">
          {isEditMode
            ? 'Update product details, price, or replace the product photo.'
            : 'Add a single item using the form, or import multiple items at once from an Excel sheet.'}
        </p>
      </div>

      {/* Mode Tabs (only shown when adding) */}
      {!isEditMode && (
        <div className="inline-flex bg-slate-200/70 p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'single'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Single Product Form
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bulk')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'bulk'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Bulk Excel Upload
          </button>
        </div>
      )}

      {/* Body */}
      {isEditMode ? (
        loadingProduct ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
            <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
            <p className="text-sm font-medium">Loading product details...</p>
          </div>
        ) : loadError || !loadedProduct ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center space-y-3">
            <AlertCircle className="w-7 h-7 text-red-600 mx-auto" />
            <p className="text-sm font-medium text-red-800">
              {loadError || 'Product not found.'}
            </p>
            <Link
              to="/"
              className="inline-block bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2 rounded-lg"
            >
              Back to Catalog
            </Link>
          </div>
        ) : (
          <SingleProductForm
            key={loadedProduct.id}
            initialProduct={loadedProduct}
            existingTypes={existingTypes}
            isEditMode
          />
        )
      ) : activeTab === 'single' ? (
        <SingleProductForm
          key="new"
          initialProduct={null}
          existingTypes={existingTypes}
          isEditMode={false}
        />
      ) : (
        <BulkUploadPanel />
      )}
    </main>
  )
}

export default AddProductPage