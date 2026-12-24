import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Package } from 'lucide-react'

function CategoryCard({ type, count = 0, imageUrl = '' }) {
  const [failedUrl, setFailedUrl] = useState('')
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl

  return (
    <Link
      to={`/category/${encodeURIComponent(type)}`}
      className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-amber-400 transition-all duration-200 flex flex-col"
    >
      <div className="aspect-[4/3] w-full bg-slate-100 flex items-center justify-center overflow-hidden">
        {showImage ? (
          <img
            src={imageUrl}
            alt={type}
            onError={() => setFailedUrl(imageUrl)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-400 group-hover:text-amber-600 transition-colors">
            <div className="p-4 rounded-2xl bg-slate-200/70 group-hover:bg-amber-100 transition-colors">
              <Package className="w-10 h-10" />
            </div>
          </div>
        )}
      </div>

      <div className="p-4 flex items-center justify-between gap-3 flex-1">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-semibold text-slate-800 group-hover:text-slate-900 truncate">
            {type}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {count} {count === 1 ? 'item' : 'items'}
          </p>
        </div>

        <span className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 text-slate-700 group-hover:bg-amber-500 group-hover:text-slate-900 transition-colors">
          <ArrowRight className="w-4 h-4" />
        </span>
      </div>
    </Link>
  )
}

export default CategoryCard