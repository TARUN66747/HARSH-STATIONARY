import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  Store,
  UserPlus
} from 'lucide-react'
import useStore from '../store/useStore'
import { getApiErrorMessage } from '../services/api'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^\+?\d{10,15}$/

function AuthPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const user = useStore((state) => state.user)
  const authLoading = useStore((state) => state.authLoading)
  const login = useStore((state) => state.login)
  const signup = useStore((state) => state.signup)

  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const from = location.state?.from
  const redirectTo =
    from?.pathname && from.pathname !== '/auth'
      ? `${from.pathname}${from.search || ''}${from.hash || ''}`
      : '/'

  // Redirect automatically once authenticated (including returning from /cart or /admin/*)
  if (!authLoading && user) {
    return <Navigate to={redirectTo} replace />
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (mode === 'login') {
      const cleanedIdentifier = identifier.trim()
      if (!cleanedIdentifier) {
        setError('Please enter your email or phone number.')
        return
      }
      if (!password) {
        setError('Please enter your password.')
        return
      }

      setSubmitting(true)
      try {
        await login({ identifier: cleanedIdentifier, password })
        navigate(redirectTo, { replace: true })
      } catch (err) {
        setError(getApiErrorMessage(err, 'Login failed. Please check your details.'))
      } finally {
        setSubmitting(false)
      }
      return
    }

    // Sign Up validation
    const cleanedName = name.trim()
    const cleanedEmail = email.trim().toLowerCase()
    const cleanedPhone = phone.replace(/[\s\-()]/g, '')

    if (!cleanedName) {
      setError('Full name is required.')
      return
    }
    if (!cleanedEmail && !cleanedPhone) {
      setError('Please provide either an email address or a phone number.')
      return
    }
    if (cleanedEmail && !EMAIL_REGEX.test(cleanedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (cleanedPhone && !PHONE_REGEX.test(cleanedPhone)) {
      setError('Phone number must contain 10 to 15 digits.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    setSubmitting(true)
    try {
      await signup({
        name: cleanedName,
        email: cleanedEmail || undefined,
        phone: cleanedPhone || undefined,
        password
      })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create account.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header */}
        <div className="bg-slate-800 text-white px-6 py-6 text-center space-y-2">
          <div className="mx-auto w-11 h-11 rounded-xl bg-amber-500 text-slate-900 flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Harsh Stationary</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            {mode === 'login'
              ? 'Sign in with your email or phone number'
              : 'Create an account to save items to your cart'}
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-3 text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-slate-900 border-b-2 border-amber-500'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`py-3 text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-white text-slate-900 border-b-2 border-amber-500'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-identifier"
                className="block text-sm font-medium text-slate-700"
              >
                Email or Phone Number
              </label>
              <input
                id="auth-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g., 9876543210 or you@example.com"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                Enter your <strong>email</strong>, your <strong>phone number</strong>, or both.
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-phone"
                  className="block text-sm font-medium text-slate-700"
                >
                  Phone Number <span className="text-slate-400 font-normal">(optional if email provided)</span>
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g., 9876543210"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-medium text-slate-700"
                >
                  Email Address <span className="text-slate-400 font-normal">(optional if phone provided)</span>
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., you@example.com"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>
            </>
          )}

          {/* Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="auth-password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'login' ? 'Enter your password' : 'Minimum 6 characters'
                }
                className="w-full rounded-lg border border-slate-300 pl-3.5 pr-10 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:bg-amber-300 text-slate-900 font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : mode === 'login' ? (
              <LogIn className="w-4 h-4" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span>
              {submitting
                ? mode === 'login'
                  ? 'Logging in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Login'
                  : 'Create Account'}
            </span>
          </button>

          <p className="text-center text-xs text-slate-500 pt-1">
            Just browsing?{' '}
            <Link
              to="/"
              className="font-semibold text-slate-800 hover:text-amber-600 underline underline-offset-2"
            >
              View catalog without logging in
            </Link>
          </p>
        </form>
      </div>
    </main>
  )
}

export default AuthPage