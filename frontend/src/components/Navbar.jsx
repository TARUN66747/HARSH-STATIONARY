import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, LogOut, Plus, Search, ShoppingCart, Store } from 'lucide-react'
import useStore from '../store/useStore'

function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()

  const user = useStore((state) => state.user)
  const totalItems = useStore((state) => state.cart?.totalItems || 0)
  const logout = useStore((state) => state.logout)

  const routeSearch =
    location.pathname === '/search'
      ? new URLSearchParams(location.search).get('q') || ''
      : ''
  const formKey = `${location.pathname}:${routeSearch}`

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const trimmed = String(formData.get('q') || '').trim()
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/')
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const isOwner = user?.role === 'owner'
  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : ''

  return (
    <header className="sticky top-0 z-40 bg-slate-800 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0 group focus:outline-none"
          >
            <div className="bg-amber-500 text-slate-900 p-2 rounded-lg group-hover:bg-amber-400 transition-colors">
              <Store className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-base sm:text-lg font-bold tracking-tight">
                Harsh Stationery
              </span>
              <span className="hidden sm:block text-[11px] text-slate-300">
                Catalog & Store
              </span>
            </div>
          </Link>

          {/* Desktop Search Bar */}
          <form
            key={`desktop-${formKey}`}
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-xl mx-4"
          >
            <div className="relative flex w-full">
              <input
                name="q"
                type="search"
                defaultValue={routeSearch}
                placeholder="Search products or types (e.g., Notebooks, Pen)..."
                aria-label="Search products"
                className="w-full rounded-l-lg bg-slate-50 text-slate-900 placeholder-slate-500 px-4 py-2 text-sm border border-transparent focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold px-4 rounded-r-lg transition-colors flex items-center gap-1.5 text-sm cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Search</span>
              </button>
            </div>
          </form>

          {/* Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {isOwner && (
              <Link
                to="/admin/add"
                className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold text-xs sm:text-sm px-2.5 sm:px-3.5 py-2 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Add Product</span>
              </Link>
            )}

            {user ? (
              <>
                <span className="hidden lg:inline text-sm text-slate-200 px-1 truncate max-w-[120px]">
                  Hi, {firstName}
                </span>

                <Link
                  to="/cart"
                  aria-label="View Cart"
                  className="relative inline-flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs sm:text-sm font-medium px-2.5 sm:px-3 py-2 rounded-lg transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span className="hidden sm:inline">Cart</span>
                  {totalItems > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500 text-slate-900 text-xs font-bold">
                      {totalItems}
                    </span>
                  )}
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Logout"
                  className="inline-flex items-center gap-1.5 border border-slate-500 hover:border-amber-400 hover:text-amber-300 text-slate-100 text-xs sm:text-sm font-medium px-2.5 sm:px-3 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-lg transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Login / Sign Up</span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Search Bar */}
        <form
          key={`mobile-${formKey}`}
          onSubmit={handleSearchSubmit}
          className="mt-3 md:hidden"
        >
          <div className="relative flex w-full">
            <input
              name="q"
              type="search"
              defaultValue={routeSearch}
              placeholder="Search products or types..."
              aria-label="Search products"
              className="w-full rounded-l-lg bg-slate-50 text-slate-900 placeholder-slate-500 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="submit"
              aria-label="Search"
              className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold px-3.5 rounded-r-lg transition-colors flex items-center cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </header>
  )
}

export default Navbar