import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  PackageOpen,
  Plus,
  RefreshCw,
  Search
} from 'lucide-react'
import ProductCard from '../components/ProductCard'
import productService from '../services/productService'
import { getApiErrorMessage } from '../services/api'
import useStore from '../store/useStore'

function CategoryPage() {
  const { type: typeParam } = useParams()
  const [searchParams] = useSearchParams()
  const user = useStore((state) => state.user)
  const isOwner = user?.role === 'owner'

  const isSearchMode = typeParam === undefined
  const categoryType = typeParam || ''
  const searchQuery = (searchParams.get('q') || '').trim()
  const isEmptySearch = isSearchMode && !searchQuery

  const [retryKey, setRetryKey] = useState(0)
  const requestKey = isSearchMode
    ? `search:${searchQuery}#${retryKey}`
    : `type:${categoryType}#${retryKey}`

  const [catalogState, setCatalogState] = useState({
    key: '',
    products: [],
    error: ''
  })

  const loading = !isEmptySearch && catalogState.key !== requestKey
  const products = catalogState.key === requestKey ? catalogState.products : []
  const error = catalogState.key === requestKey ? catalogState.error : ''

  useEffect(() => {
    if (isEmptySearch) return

    let active = true
    const params = isSearchMode
      ? { search: searchQuery }
      : { type: categoryType }

    productService
      .getProducts(params)
      .then((data) => {
        if (!active) return
        setCatalogState({
          key: requestKey,
          products: data,
          error: ''
        })
      })
      .catch((err) => {
        if (!active) return
        setCatalogState({
          key: requestKey,
          products: [],
          error: getApiErrorMessage(err, 'Could not load products')
        })
      })

    return () => {
      active = false
    }
  }, [isEmptySearch, isSearchMode, searchQuery, categoryType, requestKey])

  const handleDeleted = (deletedId) => {
    setCatalogState((prev) => ({
      ...prev,
      products: prev.products.filter((item) => item.id !== deletedId)
    }))
  }

  const handleRetry = () => {
    setRetryKey((prev) => prev + 1)
  }

  const heading = isSearchMode
    ? searchQuery
      ? `Search results for "${searchQuery}"`
      : 'Search Catalog'
    : categoryType

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Categories</span>
          </Link>

          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {heading}
            </h1>
            {!loading && !error && !isEmptySearch && (
              <span className="text-sm font-medium text-slate-500">
                {products.length} {products.length === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!user && (
            <Link
              to="/auth"
              className="text-xs sm:text-sm font-semibold text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 px-3.5 py-2 rounded-lg transition-colors"
            >
              Login to save items to cart
            </Link>
          )}
          {isOwner && (
            <Link
              to="/admin/add"
              className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold text-xs sm:text-sm px-4 py-2 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </Link>
          )}
        </div>
      </div>

      {/* Empty Search Prompt */}
      {isEmptySearch && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <Search className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Enter a product name or type
          </h2>
          <p className="text-sm text-slate-500">
            Use the search bar above to filter items across Harsh Stationary.
          </p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="min-h-[30vh] flex flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
          <p className="text-sm font-medium">Loading products...</p>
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

      {/* No Results State */}
      {!loading && !error && !isEmptySearch && products.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <PackageOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              No matching products found
            </h2>
            <p className="text-sm text-slate-500">
              {isSearchMode
                ? 'Try a shorter keyword or browse categories from the home page.'
                : 'No products are listed under this category yet.'}
            </p>
          </div>
          <Link
            to="/"
            className="inline-block bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
          >
            Back to Categories
          </Link>
        </div>
      )}

      {/* Product Grid */}
      {!loading && !error && !isEmptySearch && products.length > 0 && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onDeleted={handleDeleted}
            />
          ))}
        </section>
      )}
    </main>
  )
}

export default CategoryPage