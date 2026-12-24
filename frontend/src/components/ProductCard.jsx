import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Loader2,
  Minus,
  Package,
  Pencil,
  Plus,
  ShoppingCart,
  Trash2
} from 'lucide-react'
import useStore from '../store/useStore'
import productService from '../services/productService'
import { getApiErrorMessage } from '../services/api'

function ProductCard({ product, onDeleted }) {
  const user = useStore((state) => state.user)
  const cartItems = useStore((state) => state.cart?.items || [])
  const addToCart = useStore((state) => state.addToCart)
  const updateCartQuantity = useStore((state) => state.updateCartQuantity)
  const removeFromCart = useStore((state) => state.removeFromCart)
  const fetchCart = useStore((state) => state.fetchCart)

  const [failedUrl, setFailedUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const isOwner = user?.role === 'owner'
  const showImage = Boolean(product.imageUrl) && failedUrl !== product.imageUrl

  const cartEntry = cartItems.find((item) => item.product?.id === product.id)
  const quantityInCart = cartEntry?.quantity || 0

  const formattedPrice = Number(product.price).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })

  const handleAdd = async () => {
    setError('')
    setBusy(true)
    try {
      await addToCart(product.id, 1)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not add item to cart'))
    } finally {
      setBusy(false)
    }
  }

  const handleQuantityChange = async (nextQty) => {
    setError('')
    setBusy(true)
    try {
      await updateCartQuantity(product.id, nextQty)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update cart'))
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async () => {
    setError('')
    setBusy(true)
    try {
      await removeFromCart(product.id)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not remove item'))
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This also removes it from customer carts.`
    )
    if (!confirmed) return

    setError('')
    setDeleting(true)
    try {
      await productService.deleteProduct(product.id)
      if (user) {
        await fetchCart()
      }
      if (onDeleted) {
        onDeleted(product.id)
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete product'))
      setDeleting(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
      {/* Product Image */}
      <div className="aspect-[4/3] w-full bg-slate-50 border-b border-slate-100 flex items-center justify-center p-3 overflow-hidden">
        {showImage ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            onError={() => setFailedUrl(product.imageUrl)}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-slate-400">
            <Package className="w-10 h-10" />
            <span className="text-xs">No image</span>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="p-4 flex flex-col flex-1 gap-3">
        <div className="space-y-1.5 flex-1">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-block text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
              {product.type}
            </span>
            <span className="text-lg font-bold text-slate-900 shrink-0">
              ₹{formattedPrice}
            </span>
          </div>

          <h3 className="text-base font-semibold text-slate-800 line-clamp-2 leading-snug">
            {product.name}
          </h3>

          <p
            className="text-[11px] font-mono text-slate-400 truncate"
            title={product.id}
          >
            ID: {product.id}
          </p>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
            {error}
          </p>
        )}

        {/* Cart Controls — visible only when logged in */}
        {user && (
          <div className="pt-1">
            {quantityInCart === 0 ? (
              <button
                type="button"
                onClick={handleAdd}
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:bg-amber-300 text-slate-900 font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShoppingCart className="w-4 h-4" />
                )}
                <span>{busy ? 'Adding...' : 'Add to Cart'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-slate-50 flex-1 justify-between">
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(quantityInCart - 1)}
                    disabled={busy}
                    aria-label="Decrease quantity"
                    className="px-3 py-2 hover:bg-slate-200 text-slate-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold text-slate-900 px-2">
                    {busy ? '...' : `${quantityInCart} in cart`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(quantityInCart + 1)}
                    disabled={busy}
                    aria-label="Increase quantity"
                    className="px-3 py-2 hover:bg-slate-200 text-slate-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={busy}
                  title="Remove from cart"
                  aria-label="Remove from cart"
                  className="p-2.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Owner Edit / Delete Controls */}
        {isOwner && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <Link
              to={`/admin/edit/${product.id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 py-2 px-3 rounded-lg transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Link>

            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-60 py-2 px-3 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {deleting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              <span>{deleting ? 'Deleting...' : 'Delete'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default ProductCard