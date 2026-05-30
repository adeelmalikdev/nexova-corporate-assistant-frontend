import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDepartments, getRoles } from '../../api/client.js'
import { LoadingSpinner } from '../../components/shared/LoadingSpinner.jsx'
import { useAuth } from '../../context/useAuth.js'
import { useEmployees } from '../../hooks/useEmployees.js'

const ROLE_LEVEL = {
  employee: 1,
  manager: 2,
  dept_head: 3,
  hr_admin: 4,
  admin: 5,
}

const initialForm = {
  full_name: '',
  email: '',
  department_id: '',
  role_id: '',
}

function normalizeRoleKey(role) {
  const raw = role?.name ?? role?.role_name ?? role?.value ?? role?.id ?? role?.role_id
  return String(raw ?? '').trim().toLowerCase()
}

function buildUsernamePreview(fullName) {
  const parts = String(fullName ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  if (!parts.length) {
    return 'firstname.lastname'
  }

  if (parts.length === 1) {
    return parts[0].replace(/[^a-z0-9]/g, '')
  }

  const first = parts[0].replace(/[^a-z0-9]/g, '')
  const last = parts[parts.length - 1].replace(/[^a-z0-9]/g, '')

  return `${first}.${last}`
}

function toRoleId(role) {
  return role.id ?? role.role_id ?? role.value ?? role.name
}

function toRoleLabel(role) {
  return role.display_name ?? role.displayName ?? role.name ?? role.role_name ?? role.label ?? role.value ?? role.id
}

function toDepartmentId(department) {
  return department.id ?? department.department_id ?? department.value
}

function toDepartmentLabel(department) {
  return department.display_name ?? department.displayName ?? department.name ?? department.department_name ?? department.label ?? department.id
}

export function RegisterPage() {
  const { token, user } = useAuth()
  const { isLoading, isSubmitting, registerEmployee } = useEmployees(token)
  const [form, setForm] = useState(initialForm)
  const [roles, setRoles] = useState([])
  const [departments, setDepartments] = useState([])
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true

    async function loadDropdownData() {
      if (!token) {
        return
      }

      try {
        const [rolesResponse, departmentsResponse] = await Promise.all([getRoles(token), getDepartments(token)])

        if (!active) {
          return
        }

        setRoles(Array.isArray(rolesResponse) ? rolesResponse : rolesResponse?.items ?? rolesResponse?.results ?? rolesResponse?.data ?? [])
        setDepartments(
          Array.isArray(departmentsResponse)
            ? departmentsResponse
            : departmentsResponse?.items ?? departmentsResponse?.results ?? departmentsResponse?.data ?? [],
        )
      } catch (caughtError) {
        if (active) {
          setError(caughtError?.message ?? 'Failed to load registration data.')
        }
      }
    }

    void loadDropdownData()

    return () => {
      active = false
    }
  }, [token])

  const usernamePreview = buildUsernamePreview(form.full_name)

  const filteredRoles = roles.filter((role) => {
    if (user?.role === 'admin') {
      return true
    }

    if (user?.role !== 'hr_admin') {
      return false
    }

    const level = ROLE_LEVEL[normalizeRoleKey(role)] ?? 0
    return level <= ROLE_LEVEL.dept_head
  })

  async function handleSubmit(payload) {
    setError('')

    try {
      const response = await registerEmployee(payload)
      setResult(response ?? payload)
    } catch (caughtError) {
      setError(caughtError?.message ?? 'Failed to register employee.')
    }
  }

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function submitForm(event) {
    event.preventDefault()

    const email = String(form.email ?? '').trim()
    const validEmail = /^\S+@\S+\.\S+$/.test(email)

    if (!validEmail) {
      setError('Please enter a valid email address.')
      return
    }

    const payload = {
      full_name: form.full_name.trim(),
      email,
      department_id: form.department_id || null,
      role_id: form.role_id || null,
      username: usernamePreview,
    }

    await handleSubmit(payload)
  }

  async function copyTempPassword(password) {
    if (!password) {
      return
    }

    await navigator.clipboard.writeText(password)
  }

  function resetForm() {
    setForm(initialForm)
    setError('')
    setResult(null)
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-gray-800 bg-gray-900/80 p-6 shadow-2xl shadow-black/20">
        <p className="text-xs uppercase tracking-[0.3em] text-gray-500">HR onboarding</p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-50">Register employee</h1>
        <p className="mt-2 text-sm text-gray-400">
          Create access credentials, assign departments, and scope domain access for new employees.
        </p>
      </section>

      {error ? <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p> : null}

      {isLoading ? (
        <div className="flex min-h-48 items-center justify-center rounded-2xl border border-gray-800 bg-gray-900">
          <LoadingSpinner label="Loading registration data" />
        </div>
      ) : result ? (
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">
          <h2 className="text-xl font-semibold text-emerald-100">Employee Registered Successfully</h2>
          <dl className="mt-4 grid gap-3 text-sm text-gray-200 md:grid-cols-2">
            <div>
              <dt className="text-gray-400">Full name</dt>
              <dd>{result.full_name ?? form.full_name}</dd>
            </div>
            <div>
              <dt className="text-gray-400">Email</dt>
              <dd>{result.email ?? form.email}</dd>
            </div>
            <div>
              <dt className="text-gray-400">Employee ID</dt>
              <dd>{result.employee_id ?? result.employee?.employee_id ?? 'Generated on backend'}</dd>
            </div>
            <div>
              <dt className="text-gray-400">Username</dt>
              <dd>{result.username ?? result.employee?.username ?? usernamePreview}</dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-amber-300">Temporary Password</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-lg text-amber-100">
                {result.temporary_password ?? result.temp_password ?? result.password ?? 'Not returned by API'}
              </p>
              <button
                type="button"
                onClick={() => void copyTempPassword(result.temporary_password ?? result.temp_password ?? result.password)}
                className="rounded-full border border-amber-400/40 bg-amber-500/20 px-4 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
              >
                Copy
              </button>
            </div>
          </div>

          <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            WARNING: This password will not be shown again. Share it with the employee securely.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              Register Another
            </button>
            <Link
              to="/admin/employees"
              className="rounded-full border border-gray-700 px-4 py-2 text-sm font-semibold text-gray-100 transition hover:bg-gray-800"
            >
              View Employees
            </Link>
          </div>
        </section>
      ) : (
        <form onSubmit={submitForm} className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-gray-300 md:col-span-2">
              <span>Full Name</span>
              <input
                type="text"
                value={form.full_name}
                onChange={(event) => updateField('full_name', event.target.value)}
                required
                className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
              />
            </label>

            <label className="space-y-2 text-sm text-gray-300 md:col-span-2">
              <span>Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                required
                className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
              />
            </label>

            <label className="space-y-2 text-sm text-gray-300">
              <span>Department</span>
              <select
                value={form.department_id}
                onChange={(event) => updateField('department_id', event.target.value)}
                required
                className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
              >
                <option value="">Select department</option>
                {departments.map((department) => {
                  const departmentId = toDepartmentId(department)
                  const departmentLabel = toDepartmentLabel(department)

                  return (
                    <option key={departmentId} value={departmentId}>
                      {departmentLabel}
                    </option>
                  )
                })}
              </select>
            </label>

            <label className="space-y-2 text-sm text-gray-300">
              <span>Role</span>
              <select
                value={form.role_id}
                onChange={(event) => updateField('role_id', event.target.value)}
                required
                className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
              >
                <option value="">Select role</option>
                {filteredRoles.map((role) => {
                  const roleId = toRoleId(role)
                  const roleLabel = toRoleLabel(role)

                  return (
                    <option key={roleId} value={roleId}>
                      {roleLabel}
                    </option>
                  )
                })}
              </select>
            </label>
          </div>

          <div className="mt-4 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
            <p className="text-xs uppercase tracking-[0.2em] text-sky-300">Username preview</p>
            <p className="mt-1 font-mono text-base text-sky-100">{usernamePreview}</p>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Registering...' : 'Register Employee'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}