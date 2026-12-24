import api from './api'

const getCart = async () => {
  const response = await api.get('/cart')
  return response.data
}

const addToCart = async (productId, quantity = 1) => {
  const response = await api.post('/cart/add', { productId, quantity })
  return response.data
}

const updateQuantity = async (productId, quantity) => {
  const response = await api.put(`/cart/${productId}`, { quantity })
  return response.data
}

const removeFromCart = async (productId) => {
  const response = await api.delete(`/cart/remove/${productId}`)
  return response.data
}

export default {
  getCart,
  addToCart,
  updateQuantity,
  removeFromCart
}