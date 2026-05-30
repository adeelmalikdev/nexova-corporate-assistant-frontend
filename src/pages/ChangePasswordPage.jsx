import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { changePassword } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

export function ChangePasswordPage() {
  const { token, logout, user } = useAuth()
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [redirectDelay, setRedirectDelay] = useState(null)

  useEffect(() => {
    document.title = 'Nexova | Change Password'
  }, [])

  const requirements = useMemo(
    () => [
      { label: 'At least 8 characters', met: newPassword.length >= 8 },
      { label: 'One uppercase letter', met: /[A-Z]/.test(newPassword) },
      { label: 'One lowercase letter', met: /[a-z]/.test(newPassword) },
      { label: 'One number', met: /\d/.test(newPassword) },
      { label: 'One special character', met: /[^A-Za-z0-9]/.test(newPassword) },
    ],
    [newPassword],
  )

  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword
  const allRequirementsMet = requirements.every((requirement) => requirement.met)
  const canSubmit = allRequirementsMet && passwordsMatch && currentPassword.length > 0 && !submitting

  const hasTemporaryPasswordWarning = Boolean(user?.force_password_change)
  const temporaryPasswordExpiryLabel = useMemo(() => {
    const candidate =
      user?.temporary_password_expires_at ??
      user?.temp_password_expires_at ??
      user?.password_expires_at ??
      null

    if (candidate == null) {
      return null
    }

    if (typeof candidate === 'number') {
      if (candidate > 1000000000000) {
        return new Date(candidate).toLocaleString()
      }

      return null
    }

    const parsedDate = new Date(candidate)
    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate.toLocaleString()
  }, [user])

  useEffect(() => {
    if (redirectDelay == null) {
      return undefined
    }

    if (redirectDelay <= 0) {
      navigate('/login', { replace: true })
      return undefined
    }

    const timer = window.setTimeout(() => {
      setRedirectDelay((current) => (current == null ? current : current - 2000))
    }, 2000)

    return () => window.clearTimeout(timer)
  }, [navigate, redirectDelay])

  async function handleSubmit(event) {
    event.preventDefault()

    if (newPassword !== confirmPassword) {
      setError('New password confirmation does not match.')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      await changePassword(token, currentPassword, newPassword)
      setSuccess('Password changed. Please login again.')
      await logout()
      setRedirectDelay(2000)
    } catch (caughtError) {
      setError(caughtError?.message ?? 'Unable to change password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-950 px-4 py-10 text-gray-100">
      <div className="relative w-full max-w-xl overflow-hidden rounded-[2rem] border border-gray-800 bg-gray-900/90 p-8 shadow-2xl shadow-black/40 backdrop-blur">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(79,70,229,0.16),_transparent_36%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.1),_transparent_30%)]" />

        <div className="relative">
          <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Security policy</p>
          <h1 className="mt-3 text-3xl font-semibold text-gray-50">Change password</h1>
          <p className="mt-2 text-sm text-gray-400">You must set a new password before continuing.</p>
          {hasTemporaryPasswordWarning ? (
            <p className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-50">
              Temporary password warning
              {temporaryPasswordExpiryLabel ? `: expires on ${temporaryPasswordExpiryLabel}.` : ': this password is time-limited and should be replaced immediately.'}
            </p>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <label className="block space-y-2 text-sm text-gray-300">
              <span>Current password</span>
              <div className="flex items-stretch overflow-hidden rounded-2xl border border-gray-700 bg-gray-950/80 focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent px-4 py-3 text-gray-100 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((current) => !current)}
                  className="border-l border-gray-700 px-4 text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 transition hover:bg-white/5 hover:text-gray-200"
                >
                  {showCurrentPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <label className="block space-y-2 text-sm text-gray-300">
              <span>New password</span>
              <div className="flex items-stretch overflow-hidden rounded-2xl border border-gray-700 bg-gray-950/80 focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent px-4 py-3 text-gray-100 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((current) => !current)}
                  className="border-l border-gray-700 px-4 text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 transition hover:bg-white/5 hover:text-gray-200"
                >
                  {showNewPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <div className="rounded-2xl border border-gray-800 bg-gray-950/60 p-4">
              <p className="text-sm font-medium text-gray-200">Password requirements</p>
              <ul className="mt-3 grid gap-2 text-sm text-gray-400 sm:grid-cols-2">
                {requirements.map((requirement) => (
                  <li key={requirement.label} className={requirement.met ? 'text-emerald-300' : ''}>
                    <span className="mr-2 inline-block w-4">{requirement.met ? '✓' : '•'}</span>
                    {requirement.label}
                  </li>
                ))}
              </ul>
            </div>

            <label className="block space-y-2 text-sm text-gray-300">
              <span>Confirm new password</span>
              <div className="flex items-stretch overflow-hidden rounded-2xl border border-gray-700 bg-gray-950/80 focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent px-4 py-3 text-gray-100 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((current) => !current)}
                  className="border-l border-gray-700 px-4 text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 transition hover:bg-white/5 hover:text-gray-200"
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <p className={passwordsMatch ? 'text-emerald-300' : 'text-amber-300'}>
                {confirmPassword.length ? (passwordsMatch ? 'Passwords match' : 'Passwords do not match') : 'Re-enter the new password'}
              </p>
            </label>

            {error ? <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p> : null}
            {success ? (
              <p className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                {success}
                {redirectDelay != null ? ' Redirecting to login...' : ''}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex w-full items-center justify-center rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Updating...
                </span>
              ) : (
                'Update password'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}