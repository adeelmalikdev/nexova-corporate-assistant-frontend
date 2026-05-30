import { useMemo, useState } from 'react'

const initialForm = {
  username: '',
  full_name: '',
  email: '',
  employee_id: '',
  department_id: '',
  role_id: '',
  allowed_domains: '',
  password: '',
  force_password_change: true,
}

export function RegisterForm({ departments = [], roles = [], onSubmit, isSubmitting = false }) {
  const [form, setForm] = useState(initialForm)

  const domainList = useMemo(() => {
    return form.allowed_domains
      .split(',')
      .map((domain) => domain.trim())
      .filter(Boolean)
  }, [form.allowed_domains])

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    await onSubmit?.({
      ...form,
      employee_id: form.employee_id || null,
      department_id: form.department_id || null,
      role_id: form.role_id || null,
      allowed_domains: domainList,
    })

    setForm(initialForm)
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-gray-100">Register employee</h3>
        <p className="mt-1 text-sm text-gray-400">Create access, assign role, and map domain permissions.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2 text-sm text-gray-300">
          <span>Username</span>
          <input
            value={form.username}
            onChange={(event) => updateField('username', event.target.value)}
            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
            required
          />
        </label>
        <label className="space-y-2 text-sm text-gray-300">
          <span>Full name</span>
          <input
            value={form.full_name}
            onChange={(event) => updateField('full_name', event.target.value)}
            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
            required
          />
        </label>
        <label className="space-y-2 text-sm text-gray-300">
          <span>Email</span>
          <input
            type="email"
            value={form.email}
            onChange={(event) => updateField('email', event.target.value)}
            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
            required
          />
        </label>
        <label className="space-y-2 text-sm text-gray-300">
          <span>Employee ID</span>
          <input
            value={form.employee_id}
            onChange={(event) => updateField('employee_id', event.target.value)}
            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
          />
        </label>
        <label className="space-y-2 text-sm text-gray-300">
          <span>Department</span>
          <select
            value={form.department_id}
            onChange={(event) => updateField('department_id', event.target.value)}
            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
          >
            <option value="">Select department</option>
            {departments.map((department) => {
              const departmentId = department.id ?? department.department_id ?? department.value
              const departmentLabel = department.name ?? department.department_name ?? department.label ?? departmentId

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
            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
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
        </label>
        <label className="space-y-2 text-sm text-gray-300 md:col-span-2">
          <span>Allowed domains</span>
          <input
            value={form.allowed_domains}
            onChange={(event) => updateField('allowed_domains', event.target.value)}
            placeholder="finance, hr, support"
            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
          />
          <p className="text-xs text-gray-500">Comma-separated domains are converted into the payload array.</p>
        </label>
        <label className="space-y-2 text-sm text-gray-300 md:col-span-2">
          <span>Temporary password</span>
          <input
            type="password"
            value={form.password}
            onChange={(event) => updateField('password', event.target.value)}
            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
          />
        </label>
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm text-gray-300">
        <input
          type="checkbox"
          checked={form.force_password_change}
          onChange={(event) => updateField('force_password_change', event.target.checked)}
          className="h-4 w-4 rounded border-gray-600 bg-gray-950 text-indigo-600 focus:ring-indigo-500/30"
        />
        Force password change at first login
      </label>

      <div className="mt-5 flex items-center justify-end gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Submitting...' : 'Register employee'}
        </button>
      </div>
    </form>
  )
}