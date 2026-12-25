import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2
} from 'lucide-react'
import useStore from '../store/useStore'
import { getApiErrorMessage } from '../services/api'

const formatPrice = (value) =>
  Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })

function CartItemRow({ item, onUpdateQuantity, onRemove }) {
  const [failedUrl, setFailedUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [rowError, setRowError] = useState('')

  const { product, quantity } = item
  const lineTotal = item.lineTotal ?? product.price * quantity
  const showImage = Boolean(product.imageUrl) && failedUrl !== product.imageUrl

  const runAction = async (action, fallbackMessage) => {
    setRowError('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setRowError(getApiErrorMessage(err, fallbackMessage))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Thumbnail */}
        <div className="w-full sm:w-24 h-28 sm:h-24 shrink-0 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center p-2 overflow-hidden">
          {showImage ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              onError={() => setFailedUrl(product.imageUrl)}
              className="w-full h-full object-contain"
            />
          ) : (
            <Package className="w-8 h-8 text-slate-400" />
          )}
        </div>

        {/* Info & Controls */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <span className="inline-block text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                {product.type}
              </span>
              <h3 className="text-base font-semibold text-slate-900 leading-snug">
                {product.name}
              </h3>
              <p className="text-xs text-slate-500">
                Unit price: ₹{formatPrice(product.price)}
              </p>
              <p
                className="text-[11px] font-mono text-slate-400 truncate"
                title={product.id}
              >
                ID: {product.id}
              </p>
            </div>

            <div className="text-right shrink-0">
              <p className="text-base sm:text-lg font-bold text-slate-900">
                ₹{formatPrice(lineTotal)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-slate-50">
              <button
                type="button"
                disabled={busy}
                aria-label="Decrease quantity"
                onClick={() =>
                  runAction(
                    () => onUpdateQuantity(product.id, quantity - 1),
                    'Could not update quantity'
                  )
                }
                className="px-3 py-1.5 hover:bg-slate-200 text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-3.5 text-sm font-semibold text-slate-900 min-w-[40px] text-center">
                {busy ? '...' : quantity}
              </span>
              <button
                type="button"
                disabled={busy}
                aria-label="Increase quantity"
                onClick={() =>
                  runAction(
                    () => onUpdateQuantity(product.id, quantity + 1),
                    'Could not update quantity'
                  )
                }
                className="px-3 py-1.5 hover:bg-slate-200 text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  () => onRemove(product.id),
                  'Could not remove item'
                )
              }
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      </div>

      {rowError && (
        <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{rowError}</span>
        </div>
      )}
    </div>
  )
}

function CartPage() {
  const user = useStore((state) => state.user)
  const cart = useStore((state) => state.cart)
  const cartLoading = useStore((state) => state.cartLoading)
  const fetchCart = useStore((state) => state.fetchCart)
  const updateCartQuantity = useStore((state) => state.updateCartQuantity)
  const removeFromCart = useStore((state) => state.removeFromCart)

  useEffect(() => {
    fetchCart()
  }, [fetchCart])

  const items = cart?.items || []
  const totalItems = cart?.totalItems || 0
  const totalPrice = cart?.totalPrice || 0

  // Set VITE_SHOP_WHATSAPP=91XXXXXXXXXX in frontend/.env to direct messages straight to the shop owner
  const shopPhoneDigits = (import.meta.env.VITE_SHOP_WHATSAPP || '').replace(/\D/g, '')

  const buildWhatsAppUrl = () => {
    const lines = [
      'Hello Harsh Stationery, I would like to inquire about these saved items:',
      '',
      ...items.map(
        (item, index) =>
          `${index + 1}. ${item.product.name} (${item.product.type}) - Qty: ${item.quantity} - ₹${formatPrice(item.lineTotal ?? item.product.price * item.quantity)}`
      ),
      '',
      `Estimated Total: ₹${formatPrice(totalPrice)}`
    ]

    if (user?.name) {
      lines.push(`Customer: ${user.name}`)
    }
    if (user?.phone) {
      lines.push(`Phone: ${user.phone}`)
    }

    const encoded = encodeURIComponent(lines.join('\n'))
    return `https://wa.me/${shopPhoneDigits}?text=${encoded}`
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-2 border-b border-slate-200 pb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Continue Browsing</span>
        </Link>

        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Your Saved Cart
          </h1>
          {totalItems > 0 && (
            <span className="text-sm font-medium text-slate-500">
              {totalItems} {totalItems === 1 ? 'unit' : 'units'}
            </span>
          )}
        </div>
      </div>

      {/* Initial Load Spinner */}
      {cartLoading && items.length === 0 ? (
        <div className="min-h-[30vh] flex flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
          <p className="text-sm font-medium">Loading your cart...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Your cart is empty
            </h2>
            <p className="text-sm text-slate-500">
              Browse product categories and add items here to keep track of them.
            </p>
          </div>
          <Link
            to="/"
            className="inline-block bg-amber-500 hover:bg-amber-400 text-slate-900 text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
          >
            Browse Categories
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <CartItemRow
                key={item.product.id}
                item={item}
                onUpdateQuantity={updateCartQuantity}
                onRemove={removeFromCart}
              />
            ))}
          </div>

          {/* Summary Card (No Online Purchase / Inquiry Only) */}
          <aside className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-slate-900">Cart Summary</h2>

            <div className="space-y-2 text-sm border-y border-slate-100 py-3">
              <div className="flex items-center justify-between text-slate-600">
                <span>Products</span>
                <span className="font-medium text-slate-900">{items.length}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Total Quantity</span>
                <span className="font-medium text-slate-900">{totalItems}</span>
              </div>
              <div className="flex items-center justify-between text-base font-bold text-slate-900 pt-2">
                <span>Estimated Total</span>
                <span>₹{formatPrice(totalPrice)}</span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              This website is a catalog only—there is no online payment or
              checkout. Share your saved list directly with the shop to check
              availability and pricing.
            </p>

            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm py-3 px-4 rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Cart on WhatsApp</span>
            </a>

            <Link
              to="/"
              className="w-full inline-flex items-center justify-center border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors"
            >
              Add More Items
            </Link>
          </aside>
        </div>
      )}
    </main>
  )
}

export default CartPage