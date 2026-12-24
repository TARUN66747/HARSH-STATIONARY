import api from './api'

const signup = async ({ name, email, phone, password }) => {
  const response = await api.post('/auth/signup', { name, email, phone, password })
  return response.data
}

const login = async ({ identifier, password }) => {
  const response = await api.post('/auth/login', { identifier, password })
  return response.data
}

const getMe = async () => {
  const response = await api.get('/auth/me')
  return response.data
}

export default {
  signup,
  login,
  getMe
}