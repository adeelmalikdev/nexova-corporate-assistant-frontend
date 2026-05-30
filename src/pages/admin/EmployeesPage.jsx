import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EmployeeTable } from '../../components/admin/EmployeeTable.jsx'
import { LoadingSpinner } from '../../components/shared/LoadingSpinner.jsx'
import { useAuth } from '../../context/useAuth.js'
import { useEmployees } from '../../hooks/useEmployees.js'

const PAGE_SIZE = 20

function normalizeText(value) {
  return String(value ?? '').trim().toLowerCase()
}

function formatDate(value) {
  if (!value) {
    return 'N/A'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'N/A'
  }

  return date.toLocaleString()
}

export function EmployeesPage() {
  const { token, user } = useAuth()
  const {
    employees,
    pendingEmployees,
    roles,
    isLoading,
    isSubmitting,
    error,
    verifyEmployee,
    deactivateEmployee,
    updateEmployeeRole,
  } = useEmployees(token)
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'pending' ? 'pending' : 'all'
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [viewEmployee, setViewEmployee] = useState(null)
  const [pendingToDeactivate, setPendingToDeactivate] = useState(null)
  const [optimisticallyApprovedIds, setOptimisticallyApprovedIds] = useState([])
  const [toast, setToast] = useState('')
  const canAdminActions = user?.role === 'admin'

  useEffect(() => {
    if (!toast) {
      return undefined
    }

    const id = window.setTimeout(() => {
      setToast('')
    }, 3000)

    return () => {
      window.clearTimeout(id)
    }
  }, [toast])

  const filteredEmployees = useMemo(() => {
    const term = normalizeText(search)

    if (!term) {
      return employees
    }

    return employees.filter((employee) => {
      const blob = [employee.full_name, employee.name, employee.username, employee.email]
        .map(normalizeText)
        .join(' ')

      return blob.includes(term)
    })
  }, [employees, search])

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE))
  const visiblePage = Math.min(currentPage, totalPages)
  const pagedEmployees = useMemo(() => {
    const start = (visiblePage - 1) * PAGE_SIZE
    return filteredEmployees.slice(start, start + PAGE_SIZE)
  }, [filteredEmployees, visiblePage])

  const pendingCards = useMemo(() => {
    return pendingEmployees.filter((employee) => {
      const id = employee.id ?? employee.employee_id ?? employee.username
      return !optimisticallyApprovedIds.includes(id)
    })
  }, [optimisticallyApprovedIds, pendingEmployees])

  function switchTab(nextTab) {
    setSearchParams(nextTab === 'pending' ? { tab: 'pending' } : {})
  }

  async function handleRoleChange(id, roleId) {
    if (!roleId) {
      return
    }

    await updateEmployeeRole(id, roleId, { refreshData: true })
    setToast('Employee role updated successfully.')
  }

  async function confirmDeactivate() {
    if (!pendingToDeactivate) {
      return
    }

    await deactivateEmployee(pendingToDeactivate.id, { refreshData: true })
    setPendingToDeactivate(null)
    setToast('Employee deactivated successfully.')
  }

  async function handleApprovePending(employeeId) {
    setOptimisticallyApprovedIds((current) => [...current, employeeId])

    try {
      await verifyEmployee(employeeId, { refreshData: true })
      setToast('Employee approved successfully.')
    } catch (caughtError) {
      setOptimisticallyApprovedIds((current) => current.filter((id) => id !== employeeId))
      setToast(caughtError?.message ?? 'Failed to approve employee.')
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-gray-800 bg-gray-900/80 p-6 shadow-2xl shadow-black/20">
        <p className="text-xs uppercase tracking-[0.3em] text-gray-500">HR administration</p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-50">Employees and access</h1>
        <p className="mt-2 text-sm text-gray-400">
          Review employee records, update roles, and process pending approvals.
        </p>
      </section>

      {error ? <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p> : null}
      {toast ? <p className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{toast}</p> : null}

      {isLoading ? (
        <div className="flex min-h-48 items-center justify-center rounded-2xl border border-gray-800 bg-gray-900">
          <LoadingSpinner label="Loading employee data" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="inline-flex rounded-full border border-gray-700 bg-gray-900/70 p-1">
            <button
              type="button"
              onClick={() => switchTab('all')}
              className={`rounded-full px-4 py-2 text-sm transition ${
                activeTab === 'all' ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              All Employees
            </button>
            <button
              type="button"
              onClick={() => switchTab('pending')}
              className={`rounded-full px-4 py-2 text-sm transition ${
                activeTab === 'pending' ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              Pending Verification
            </button>
          </div>

          {activeTab === 'all' ? (
            <>
              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <label className="space-y-2 text-sm text-gray-300">
                  <span>Search employees by name, username, or email</span>
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value)
                      setCurrentPage(1)
                    }}
                    placeholder="Type to filter employees..."
                    className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
                  />
                </label>
              </div>

              <EmployeeTable
                employees={pagedEmployees}
                roles={roles}
                canDeactivate={canAdminActions}
                canChangeRole={canAdminActions}
                onView={(employee) => setViewEmployee(employee)}
                onDeactivate={(id, employee) => setPendingToDeactivate({ id, employee })}
                onRoleChange={handleRoleChange}
              />

              <div className="flex items-center justify-between rounded-2xl border border-gray-800 bg-gray-900 px-4 py-3 text-sm text-gray-300">
                <span>
                  {filteredEmployees.length
                    ? `Showing ${(visiblePage - 1) * PAGE_SIZE + 1} - ${Math.min(visiblePage * PAGE_SIZE, filteredEmployees.length)} of ${filteredEmployees.length}`
                    : 'No matching employees'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(1, Math.min(page, totalPages) - 1))}
                    disabled={visiblePage === 1}
                    className="rounded-full border border-gray-700 px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="px-2 text-xs uppercase tracking-[0.18em] text-gray-500">
                    Page {visiblePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, Math.min(page, totalPages) + 1))}
                    disabled={visiblePage === totalPages}
                    className="rounded-full border border-gray-700 px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : (
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {pendingCards.length ? (
                pendingCards.map((employee) => {
                  const id = employee.id ?? employee.employee_id ?? employee.username
                  const name = employee.full_name ?? employee.name ?? employee.username ?? 'Unnamed employee'

                  return (
                    <article key={id} className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                      <h3 className="text-lg font-semibold text-gray-100">{name}</h3>
                      <p className="mt-1 text-sm text-gray-400">{employee.email ?? 'No email'}</p>

                      <dl className="mt-4 space-y-2 text-sm text-gray-300">
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-500">Department</dt>
                          <dd>{employee.department_name ?? employee.department ?? 'N/A'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-500">Role</dt>
                          <dd>{employee.role_name ?? employee.role ?? 'N/A'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-500">Registered by</dt>
                          <dd>{employee.registered_by ?? 'N/A'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-500">Registered at</dt>
                          <dd>{formatDate(employee.registered_at ?? employee.created_at)}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-500">Temp password expires</dt>
                          <dd>{formatDate(employee.temp_password_expires_at ?? employee.password_expires_at)}</dd>
                        </div>
                      </dl>

                      <button
                        type="button"
                        onClick={() => void handleApprovePending(id)}
                        disabled={isSubmitting}
                        className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Approve
                      </button>
                    </article>
                  )
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-700 bg-gray-900/60 p-8 text-center text-sm text-gray-400 md:col-span-2 xl:col-span-3">
                  No pending verification requests.
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {pendingToDeactivate ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-gray-950/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 p-5">
            <h3 className="text-lg font-semibold text-gray-100">Confirm deactivation</h3>
            <p className="mt-2 text-sm text-gray-300">
              Deactivate {pendingToDeactivate.employee?.full_name ?? pendingToDeactivate.employee?.username ?? 'this employee'}?
            </p>
            <p className="mt-1 text-xs text-gray-500">This action should be used only for accounts that must lose platform access.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingToDeactivate(null)}
                className="rounded-full border border-gray-700 px-4 py-2 text-sm text-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDeactivate()}
                className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
              >
                Deactivate
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {viewEmployee ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-gray-950/80 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-gray-700 bg-gray-900 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-100">Employee details</h3>
                <p className="mt-1 text-sm text-gray-400">{viewEmployee.full_name ?? viewEmployee.name ?? 'N/A'}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewEmployee(null)}
                className="rounded-full border border-gray-700 px-3 py-1.5 text-xs text-gray-200"
              >
                Close
              </button>
            </div>
            <dl className="mt-4 grid gap-3 text-sm text-gray-300 md:grid-cols-2">
              <div>
                <dt className="text-gray-500">Employee ID</dt>
                <dd>{viewEmployee.employee_id ?? viewEmployee.id ?? 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Username</dt>
                <dd>{viewEmployee.username ?? 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Email</dt>
                <dd>{viewEmployee.email ?? 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Role</dt>
                <dd>{viewEmployee.role_name ?? viewEmployee.role ?? 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Department</dt>
                <dd>{viewEmployee.department_name ?? viewEmployee.department ?? 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Last login</dt>
                <dd>{formatDate(viewEmployee.last_login_at ?? viewEmployee.last_login)}</dd>
              </div>
            </dl>
          </div>
        </div>
      ) : null}
    </div>
  )
}