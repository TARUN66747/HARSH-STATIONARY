import api from './api'

const getProducts = async ({ type, search } = {}) => {
  const params = {}
  if (type && type.trim() && type.toLowerCase() !== 'all') {
    params.type = type.trim()
  }
  if (search && search.trim()) {
    params.search = search.trim()
  }

  const response = await api.get('/products', { params })
  return response.data
}

const getTypes = async () => {
  const response = await api.get('/products/types')
  return response.data
}

const getProductById = async (id) => {
  const response = await api.get(`/products/${id}`)
  return response.data
}

const createProduct = async (payload) => {
  // Accepts either a FormData instance (with image file) or a plain JSON object
  const response = await api.post('/products', payload)
  return response.data
}

const bulkUpload = async (file) => {
  const formData = new FormData()
  formData.append('file', file)

  const response = await api.post('/products/bulk', formData)
  return response.data
}

const updateProduct = async (id, payload) => {
  const response = await api.put(`/products/${id}`, payload)
  return response.data
}

const deleteProduct = async (id) => {
  await api.delete(`/products/${id}`)
}

const downloadTemplate = async () => {
  const response = await api.get('/products/template', {
    responseType: 'blob'
  })

  const blobUrl = window.URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = blobUrl
  link.setAttribute('download', 'harsh-stationary-products-template.xlsx')
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(blobUrl)
}

export default {
  getProducts,
  getTypes,
  getProductById,
  createProduct,
  bulkUpload,
  updateProduct,
  deleteProduct,
  downloadTemplate
}