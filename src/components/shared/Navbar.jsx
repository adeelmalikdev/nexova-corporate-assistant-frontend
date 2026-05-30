import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth.js'
import { DomainBadge } from './DomainBadge.jsx'

const baseLinkClass =
  'rounded-full px-3 py-2 text-sm font-medium transition hover:bg-white/5 hover:text-white'

const roleVariants = {
  admin: 'bg-red-500/15 text-red-200 ring-red-400/30',
  hr_admin: 'bg-orange-500/15 text-orange-200 ring-orange-400/30',
  dept_head: 'bg-yellow-500/15 text-yellow-200 ring-yellow-400/30',
  manager: 'bg-blue-500/15 text-blue-200 ring-blue-400/30',
  employee: 'bg-gray-500/15 text-gray-200 ring-gray-400/30',
}

const roleLabels = {
  admin: 'Admin',
  hr_admin: 'HR Admin',
  dept_head: 'Dept Head',
  manager: 'Manager',
  employee: 'Employee',
}

const breadcrumbLabels = {
  '/': 'Home',
  '/chat': 'Chat',
  '/admin': 'Admin',
  '/admin/employees': 'Admin / Employees',
  '/admin/register': 'Admin / Register',
  '/admin/ingest': 'Admin / Ingest',
  '/change-password': 'Change Password',
}

function navClass({ isActive }) {
  return isActive ? `${baseLinkClass} bg-white/8 text-white` : `${baseLinkClass} text-gray-300`
}

export function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const role = user?.role ?? ''
  const canSeeAdmin = ['admin', 'hr_admin'].includes(role)
  const breadcrumb = breadcrumbLabels[location.pathname] ?? location.pathname.replace(/^\//, '').replace(/-/g, ' ')
  const roleClass = roleVariants[role] ?? roleVariants.employee
  const roleLabel = roleLabels[role] ?? (role ? role.replace(/_/g, ' ') : 'Unassigned')

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) {
      document.title = 'Nexova | Admin'
    }
  }, [location.pathname])

  return (
    <header className="rounded-3xl border border-gray-800/80 bg-gray-900/80 px-4 py-4 shadow-2xl shadow-black/20 backdrop-blur md:px-6">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-2xl font-semibold tracking-tight text-indigo-300">Nexova</div>
        </div>

        <div className="hidden min-w-0 flex-1 justify-center lg:flex">
          <div className="truncate rounded-full border border-gray-800 bg-gray-950/70 px-4 py-2 text-sm text-gray-300">
            {breadcrumb}
          </div>
        </div>

        <div className="flex items-center gap-3 lg:gap-4">
          <div className="hidden min-w-0 flex-col items-end gap-2 md:flex">
            <div className="max-w-[14rem] truncate text-right text-sm font-medium text-gray-100">
              {user?.full_name || 'Unknown user'}
            </div>
            <div className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ring-1 ${roleClass}`}>
              {roleLabel}
            </div>
          </div>

          <div className="hidden flex-wrap justify-end gap-2 xl:flex">
            {user?.allowed_domains?.length ? user.allowed_domains.map((domain) => <DomainBadge key={domain} domain={domain} size="sm" />) : null}
          </div>

          {canSeeAdmin ? (
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
          ) : null}

          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-full border border-gray-700 px-3 py-2 text-sm font-medium text-gray-300 transition hover:border-gray-600 hover:bg-white/5 hover:text-white"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 md:hidden">
        <div className="min-w-0 text-sm text-gray-300">
          <span className="font-medium text-gray-100">{user?.full_name || 'Unknown user'}</span>
          <span className="mx-2 text-gray-600">·</span>
          <span>{roleLabel}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {user?.allowed_domains?.length ? user.allowed_domains.map((domain) => <DomainBadge key={domain} domain={domain} size="sm" />) : null}
        </div>
      </div>
    </header>
  )
}