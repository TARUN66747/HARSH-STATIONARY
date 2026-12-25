import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Loader2, PackageOpen, Plus, RefreshCw } from 'lucide-react'
import CategoryCard from '../components/CategoryCard'
import productService from '../services/productService'
import { getApiErrorMessage } from '../services/api'
import useStore from '../store/useStore'

function Home() {
  const user = useStore((state) => state.user)
  const isOwner = user?.role === 'owner'

  const [retryKey, setRetryKey] = useState(0)
  const [typesState, setTypesState] = useState({
    resolvedKey: -1,
    types: [],
    error: ''
  })

  const loading = typesState.resolvedKey !== retryKey
  const { types, error } = typesState

  useEffect(() => {
    let active = true

    productService
      .getTypes()
      .then((data) => {
        if (!active) return
        setTypesState({
          resolvedKey: retryKey,
          types: data,
          error: ''
        })
      })
      .catch((err) => {
        if (!active) return
        setTypesState({
          resolvedKey: retryKey,
          types: [],
          error: getApiErrorMessage(err, 'Could not load product categories')
        })
      })

    return () => {
      active = false
    }
  }, [retryKey])

  const handleRetry = () => {
    setRetryKey((prev) => prev + 1)
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Compact Welcome Banner */}
      <section className="bg-slate-800 text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-amber-400">
            Browse by Category
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Harsh Stationery Catalog
          </h1>
          <p className="text-sm sm:text-base text-slate-300">
            Pick a product category below to explore items, or use the search bar
            above to find anything by name or type.
          </p>
        </div>

        {isOwner && (
          <Link
            to="/admin/add"
            className="shrink-0 inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold text-sm px-5 py-3 rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Products</span>
          </Link>
        )}
      </section>

      {/* Loading State */}
      {loading && (
        <div className="min-h-[30vh] flex flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
          <p className="text-sm font-medium">Loading categories...</p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-red-800">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* Empty Catalog State */}
      {!loading && !error && types.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <PackageOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              No products added yet
            </h2>
            <p className="text-sm text-slate-500">
              {isOwner
                ? 'Start by adding your first product or uploading an Excel sheet.'
                : 'Check back soon once Harsh Stationery adds items to the catalog.'}
            </p>
          </div>
          {isOwner && (
            <Link
              to="/admin/add"
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Product</span>
            </Link>
          )}
        </div>
      )}

      {/* Category Grid */}
      {!loading && !error && types.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Product Types
            </h2>
            <span className="text-xs sm:text-sm font-medium text-slate-500">
              {types.length} {types.length === 1 ? 'category' : 'categories'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {types.map((item) => (
              <CategoryCard
                key={item.type}
                type={item.type}
                count={item.count}
                imageUrl={item.imageUrl}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

export default Home