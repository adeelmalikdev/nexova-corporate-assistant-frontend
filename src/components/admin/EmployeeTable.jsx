import { useMemo, useState } from 'react'

const SORTABLE_COLUMNS = new Set([
  'employee_id',
  'name',
  'username',
  'email',
  'department',
  'role',
  'status',
  'last_login',
])

function normalizeEmployee(employee) {
  const active = employee.active !== false && employee.status !== 'inactive'
  const verified = Boolean(
    employee.verified_at ?? employee.is_verified ?? employee.verified ?? (employee.status && employee.status !== 'pending'),
  )

  return {
    raw: employee,
    id: employee.id ?? employee.employee_id ?? employee.username,
    employeeId: employee.employee_id ?? employee.id ?? '—',
    name: employee.full_name ?? employee.name ?? 'Unnamed employee',
    username: employee.username ?? '—',
    email: employee.email ?? '—',
    department: employee.department_name ?? employee.department ?? '—',
    role: employee.role_name ?? employee.role ?? employee.role_id ?? '—',
    roleValue: employee.role_id ?? employee.role ?? employee.role_name ?? '',
    active,
    verified,
    status: active ? 'active' : 'inactive',
    lastLogin: employee.last_login_at ?? employee.last_login ?? employee.last_seen_at ?? null,
  }
}

function toComparableValue(row, key) {
  if (key === 'status') {
    if (!row.active) {
      return 'inactive'
    }

    return row.verified ? 'active_verified' : 'active_pending'
  }

  if (key === 'last_login') {
    return row.lastLogin ? new Date(row.lastLogin).getTime() : 0
  }

  if (key === 'employee_id') {
    return String(row.employeeId).toLowerCase()
  }

  if (key === 'name') {
    return row.name.toLowerCase()
  }

  if (key === 'username') {
    return row.username.toLowerCase()
  }

  if (key === 'email') {
    return row.email.toLowerCase()
  }

  if (key === 'department') {
    return row.department.toLowerCase()
  }

  if (key === 'role') {
    return String(row.role).toLowerCase()
  }

  return ''
}

function formatDate(value) {
  if (!value) {
    return 'Never'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Never'
  }

  return date.toLocaleString()
}

function SortHeader({ label, column, sortBy, sortOrder, onSort }) {
  const active = sortBy === column
  const indicator = active ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'

  return (
    <button
      type="button"
      onClick={() => onSort(column)}
      className="inline-flex items-center gap-1 text-left text-[11px] uppercase tracking-[0.2em] text-gray-500 transition hover:text-gray-200"
    >
      <span>{label}</span>
      <span className="text-[10px]">{indicator}</span>
    </button>
  )
}

export function EmployeeTable({
  employees = [],
  roles = [],
  canDeactivate = false,
  canChangeRole = false,
  onView,
  onDeactivate,
  onRoleChange,
}) {
  const [sortBy, setSortBy] = useState('name')
  const [sortOrder, setSortOrder] = useState('asc')

  function handleSort(column) {
    if (!SORTABLE_COLUMNS.has(column)) {
      return
    }

    if (column === sortBy) {
      setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }

    setSortBy(column)
    setSortOrder('asc')
  }

  const rows = useMemo(() => {
    const normalized = employees.map(normalizeEmployee)

    normalized.sort((left, right) => {
      const a = toComparableValue(left, sortBy)
      const b = toComparableValue(right, sortBy)

      if (a < b) {
        return sortOrder === 'asc' ? -1 : 1
      }

      if (a > b) {
        return sortOrder === 'asc' ? 1 : -1
      }

      return 0
    })

    return normalized
  }, [employees, sortBy, sortOrder])

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900">
      <div className="border-b border-gray-800 px-4 py-4">
        <h3 className="text-sm font-semibold text-gray-100">Employee registry</h3>
        <p className="mt-1 text-sm text-gray-400">Review active employees, role assignments, and account state.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-800 text-left text-sm">
          <thead className="bg-gray-950/70">
            <tr>
              <th className="px-4 py-3"><SortHeader label="Employee ID" column="employee_id" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} /></th>
              <th className="px-4 py-3"><SortHeader label="Name" column="name" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} /></th>
              <th className="px-4 py-3"><SortHeader label="Username" column="username" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} /></th>
              <th className="px-4 py-3"><SortHeader label="Email" column="email" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} /></th>
              <th className="px-4 py-3"><SortHeader label="Department" column="department" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} /></th>
              <th className="px-4 py-3"><SortHeader label="Role" column="role" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} /></th>
              <th className="px-4 py-3"><SortHeader label="Status" column="status" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} /></th>
              <th className="px-4 py-3"><SortHeader label="Last Login" column="last_login" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} /></th>
              <th className="px-4 py-3 text-[11px] uppercase tracking-[0.2em] text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {rows.length ? (
              rows.map((row) => {
                const statusBadgeClass = !row.active
                  ? 'border-gray-500/40 bg-gray-500/10 text-gray-300'
                  : row.verified
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                const statusLabel = !row.active ? 'Inactive' : row.verified ? 'Verified' : 'Pending'
                const activityLabel = row.active ? 'Active' : 'Inactive'

                return (
                  <tr key={row.id} className="bg-gray-900/40">
                    <td className="px-4 py-3 text-gray-300">{row.employeeId}</td>
                    <td className="px-4 py-3 font-medium text-gray-100">{row.name}</td>
                    <td className="px-4 py-3 text-gray-300">{row.username}</td>
                    <td className="px-4 py-3 text-gray-300">{row.email}</td>
                    <td className="px-4 py-3 text-gray-300">{row.department}</td>
                    <td className="px-4 py-3">
                      {canChangeRole ? (
                        <select
                          value={row.roleValue}
                          onChange={(event) => onRoleChange?.(row.id, event.target.value, row.raw)}
                          className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100 outline-none focus:border-indigo-500/70"
                        >
                          <option value="">Select role</option>
                          {roles.map((role) => {
                            const roleId = role.id ?? role.role_id ?? role.value ?? role.name
                            const roleLabel = role.name ?? role.role_name ?? role.label ?? role.value ?? roleId

                            return (
                              <option key={roleId} value={roleId}>
                                {roleLabel}
                              </option>
                            )
                          })}
                        </select>
                      ) : (
                        <span className="text-gray-300">{row.role}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] text-sky-200">
                          {activityLabel}
                        </span>
                        <span className={`rounded-full border px-2.5 py-1 text-[11px] ${statusBadgeClass}`}>
                          {statusLabel}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-300">{formatDate(row.lastLogin)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onView?.(row.raw)}
                          className="rounded-full border border-gray-600/70 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-gray-100 transition hover:bg-gray-800"
                        >
                          View
                        </button>
                        {canDeactivate ? (
                          <button
                            type="button"
                            onClick={() => onDeactivate?.(row.id, row.raw)}
                            className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                          >
                            Deactivate
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td className="px-4 py-8 text-sm text-gray-400" colSpan={9}>
                  No employees found for the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}