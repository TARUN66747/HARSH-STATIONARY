import { useEffect } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import CategoryPage from './pages/CategoryPage'
import CartPage from './pages/CartPage'
import AuthPage from './pages/AuthPage'
import AddProductPage from './pages/AddProductPage'
import useStore from './store/useStore'

function NotFoundPage() {
  return (
    <main className="max-w-md mx-auto mt-16 px-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
        <p className="text-5xl font-extrabold text-amber-500">404</p>
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-slate-900">Page not found</h1>
          <p className="text-sm text-slate-500">
            The page you are looking for does not exist.
          </p>
        </div>
        <Link
          to="/"
          className="inline-block bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </main>
  )
}

function App() {
  const initializeAuth = useStore((state) => state.initializeAuth)

  useEffect(() => {
    initializeAuth()
  }, [initializeAuth])

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
        <Navbar />

        <div className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/category/:type" element={<CategoryPage />} />
            <Route path="/search" element={<CategoryPage />} />
            <Route path="/auth" element={<AuthPage />} />

            <Route
              path="/cart"
              element={
                <ProtectedRoute>
                  <CartPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/add"
              element={
                <ProtectedRoute ownerOnly>
                  <AddProductPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/edit/:id"
              element={
                <ProtectedRoute ownerOnly>
                  <AddProductPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>

        <footer className="bg-slate-800 text-slate-300 text-xs py-4 px-4 mt-10">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>© {new Date().getFullYear()} Harsh Stationary</span>
            <span>Product Catalog — Visit or contact the store to order</span>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  )
}

export default App