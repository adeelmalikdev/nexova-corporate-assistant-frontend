import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { LoadingSpinner } from '../components/shared/LoadingSpinner.jsx'

export function LoginPage() {
  const { login, isLoading, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [locked, setLocked] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [lockoutRemainingMs, setLockoutRemainingMs] = useState(0)

  useEffect(() => {
    document.title = 'Nexova | Login'
  }, [])

  useEffect(() => {
    if (!locked?.expiresAt) {
      return undefined
    }

    let timer = null

    function updateRemaining() {
      const nextRemainingMs = Math.max(0, locked.expiresAt - Date.now())

      setLockoutRemainingMs(nextRemainingMs)

      if (nextRemainingMs === 0 && timer) {
        window.clearInterval(timer)
        timer = null
        window.setTimeout(() => {
          setLocked((current) => (current?.expiresAt === locked.expiresAt ? null : current))
        }, 0)
      }
    }

    updateRemaining()

    timer = window.setInterval(updateRemaining, 1000)

    return () => window.clearInterval(timer)
  }, [locked?.expiresAt])

  const lockoutLabel = useMemo(() => {
    const totalSeconds = Math.ceil(lockoutRemainingMs / 1000)
    const minutes = Math.max(1, Math.ceil(totalSeconds / 60))
    const seconds = totalSeconds % 60

    if (totalSeconds <= 0) {
      return '00:00'
    }

    if (minutes > 1) {
      return `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    }

    return `${String(totalSeconds).padStart(2, '0')}s`
  }, [lockoutRemainingMs])

  useEffect(() => {
    if (isLoading) {
      return
    }

    if (!isAuthenticated) {
      return
    }

    if (user?.force_password_change) {
      navigate('/change-password', { replace: true })
      return
    }

    navigate('/chat', { replace: true })
  }, [isAuthenticated, isLoading, navigate, user?.force_password_change])

  function normalizeLockoutExpiresAt(retryAfter) {
    if (retryAfter == null) {
      return null
    }

    if (typeof retryAfter === 'number' && Number.isFinite(retryAfter)) {
      const seconds = retryAfter > 1000 ? retryAfter : Math.max(0, retryAfter)

      return Date.now() + seconds * 1000
    }

    const numericRetryAfter = Number(retryAfter)
    if (Number.isFinite(numericRetryAfter)) {
      const seconds = numericRetryAfter > 1000 ? numericRetryAfter : Math.max(0, numericRetryAfter)

      return Date.now() + seconds * 1000
    }

    const parsedDate = new Date(retryAfter)
    if (!Number.isNaN(parsedDate.getTime())) {
      return parsedDate.getTime()
    }

    return null
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setLocked(null)

    try {
      const result = await login(username, password)

      if (result.force_password_change) {
        navigate('/change-password', { replace: true })
        return
      }

      navigate('/chat', { replace: true })
    } catch (caughtError) {
      if (caughtError?.locked) {
        setLocked({
          message: caughtError.message,
          retryAfter: caughtError.retry_after,
          expiresAt: normalizeLockoutExpiresAt(caughtError.retry_after),
        })
      } else if (caughtError?.status === 403) {
        setError('Your account is pending verification. Contact HR.')
      } else if (caughtError?.status === 401) {
        setError('Invalid username or password')
      } else {
        setError(caughtError?.message ?? 'Login failed.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 text-gray-100">
        <LoadingSpinner label="Loading authentication" />
      </div>
    )
  }

  const canShowLockoutTimer = Boolean(locked?.expiresAt)

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-950 px-4 py-10 text-gray-100">
      <div className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-gray-800 bg-gray-900/90 p-8 shadow-2xl shadow-black/40 backdrop-blur">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(79,70,229,0.16),_transparent_36%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.1),_transparent_30%)]" />

        <div className="relative">
          <div className="mb-8 text-center">
            <p className="text-4xl font-semibold tracking-tight text-indigo-300">Nexova Technologies</p>
            <p className="mt-3 text-sm uppercase tracking-[0.32em] text-gray-400">Corporate Knowledge Assistant</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-2 text-sm text-gray-300">
              <span>Username</span>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="w-full rounded-2xl border border-gray-700 bg-gray-950/80 px-4 py-3 text-gray-100 outline-none transition placeholder:text-gray-500 focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20"
                placeholder="Enter your username"
                autoComplete="username"
                required
              />
            </label>

            <label className="block space-y-2 text-sm text-gray-300">
              <span>Password</span>
              <div className="flex items-stretch overflow-hidden rounded-2xl border border-gray-700 bg-gray-950/80 focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent px-4 py-3 text-gray-100 outline-none placeholder:text-gray-500"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="border-l border-gray-700 px-4 text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 transition hover:bg-white/5 hover:text-gray-200"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            {error ? <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p> : null}

            {locked ? (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-50">
                <p>{locked.message ?? 'Account locked. Try again later.'}</p>
                {canShowLockoutTimer ? (
                  <p className="mt-1 text-xs text-amber-100/90">
                    Try again in {Math.max(1, Math.ceil(lockoutRemainingMs / 60000))} minutes. Countdown: {lockoutLabel}
                  </p>
                ) : null}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Signing in...
                </span>
              ) : (
                'Sign in'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}