import { Link, Navigate, useLocation } from 'react-router-dom'
import { Loader2, ShieldAlert } from 'lucide-react'
import useStore from '../store/useStore'

function ProtectedRoute({ children, ownerOnly = false }) {
  const location = useLocation()
  const user = useStore((state) => state.user)
  const token = useStore((state) => state.token)
  const authLoading = useStore((state) => state.authLoading)

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
        <p className="text-sm font-medium">Checking session...</p>
      </div>
    )
  }

  if (!token || !user) {
    return <Navigate to="/auth" replace state={{ from: location }} />
  }

  if (ownerOnly && user.role !== 'owner') {
    return (
      <div className="max-w-md mx-auto mt-16 px-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Access Denied</h2>
            <p className="text-sm text-slate-600 mt-1">
              This page is restricted to the Harsh Stationery shop owner.
            </p>
          </div>
          <Link
            to="/"
            className="inline-block bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
          >
            Back to Catalog
          </Link>
        </div>
      </div>
    )
  }

  return children
}

export default ProtectedRoute