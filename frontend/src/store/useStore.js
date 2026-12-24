import { create } from 'zustand'
import { AUTH_STORAGE_KEY, setAuthToken } from '../services/api'
import authService from '../services/authService'
import cartService from '../services/cartService'

const EMPTY_CART = {
  items: [],
  totalItems: 0,
  totalPrice: 0
}

const loadStoredSession = () => {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (typeof parsed?.token === 'string' && parsed?.user) {
      return { token: parsed.token, user: parsed.user }
    }
    return null
  } catch {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }
}

const saveStoredSession = (token, user) => {
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token, user }))
  } catch {
    // Ignore storage quota / privacy mode write errors
  }
}

const removeStoredSession = () => {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

const useStore = create((set, get) => ({
  user: null,
  token: null,
  authLoading: true,
  cart: EMPTY_CART,
  cartLoading: false,

  setSession: (token, user) => {
    setAuthToken(token)
    saveStoredSession(token, user)
    set({ token, user, authLoading: false })
  },

  clearSession: () => {
    setAuthToken(null)
    removeStoredSession()
    set({
      token: null,
      user: null,
      authLoading: false,
      cart: EMPTY_CART,
      cartLoading: false
    })
  },

  initializeAuth: async () => {
    const stored = loadStoredSession()
    if (!stored) {
      setAuthToken(null)
      set({ user: null, token: null, authLoading: false, cart: EMPTY_CART })
      return
    }

    setAuthToken(stored.token)
    set({ token: stored.token, user: stored.user, authLoading: true })

    try {
      const freshUser = await authService.getMe()
      saveStoredSession(stored.token, freshUser)
      set({ user: freshUser, authLoading: false })
      await get().fetchCart()
    } catch (error) {
      if (error?.response?.status === 401) {
        get().clearSession()
      } else {
        // Keep cached session if backend is temporarily unreachable
        set({ authLoading: false })
      }
    }
  },

  login: async (credentials) => {
    const data = await authService.login(credentials)
    get().setSession(data.token, data.user)
    await get().fetchCart()
    return data.user
  },

  signup: async (payload) => {
    const data = await authService.signup(payload)
    get().setSession(data.token, data.user)
    set({ cart: EMPTY_CART })
    return data.user
  },

  logout: () => {
    get().clearSession()
  },

  fetchCart: async () => {
    if (!get().token) {
      set({ cart: EMPTY_CART })
      return
    }

    set({ cartLoading: true })
    try {
      const cart = await cartService.getCart()
      set({ cart, cartLoading: false })
    } catch (error) {
      if (error?.response?.status === 401) {
        get().clearSession()
      } else {
        set({ cartLoading: false })
      }
    }
  },

  addToCart: async (productId, quantity = 1) => {
    const cart = await cartService.addToCart(productId, quantity)
    set({ cart })
    return cart
  },

  updateCartQuantity: async (productId, quantity) => {
    const cart = await cartService.updateQuantity(productId, quantity)
    set({ cart })
    return cart
  },

  removeFromCart: async (productId) => {
    const cart = await cartService.removeFromCart(productId)
    set({ cart })
    return cart
  }
}))

export default useStore