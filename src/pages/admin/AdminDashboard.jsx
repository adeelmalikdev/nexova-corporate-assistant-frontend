import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getIngestStatus } from '../../api/client.js'
import { LoadingSpinner } from '../../components/shared/LoadingSpinner.jsx'
import { useAuth } from '../../context/useAuth.js'
import { useEmployees } from '../../hooks/useEmployees.js'

function normalizeList(payload) {
  if (Array.isArray(payload)) {
    return payload
  }

  return payload?.items ?? payload?.results ?? payload?.data ?? payload?.employees ?? []
}

function extractDomainStats(payload) {
  const source = payload?.domains ?? payload?.stats ?? payload?.status ?? payload?.data ?? payload

  if (Array.isArray(source)) {
    return source
  }

  if (source && typeof source === 'object') {
    return Object.entries(source).map(([domain, entry]) => ({ domain, ...(entry ?? {}) }))
  }

  return []
}

export function AdminDashboard() {
  const { token } = useAuth()
  const { employees, pendingEmployees, isLoading, verifyEmployee, refresh } = useEmployees(token)
  const [ingestDomains, setIngestDomains] = useState([])
  const [ingestError, setIngestError] = useState('')
  const [isApproving, setIsApproving] = useState(false)

  useEffect(() => {
    document.title = 'Nexova | Admin'
  }, [])

  useEffect(() => {
    let active = true

    async function loadIngestStatus() {
      if (!token) {
        return
      }

      try {
        const statusResponse = await getIngestStatus(token)

        if (!active) {
          return
        }

        setIngestDomains(extractDomainStats(statusResponse))
        setIngestError('')
      } catch (caughtError) {
        if (!active) {
          return
        }

        setIngestError(caughtError?.message ?? 'Unable to load ingest status.')
      }
    }

    void loadIngestStatus()

    return () => {
      active = false
    }
  }, [token])

  const activeEmployeesCount = useMemo(() => {
    return employees.filter((employee) => employee.active !== false && employee.status !== 'inactive').length
  }, [employees])

  const statsCards = useMemo(() => {
    const domainCards = ingestDomains.map((domainEntry) => {
      const domainName = String(domainEntry.domain ?? domainEntry.name ?? domainEntry.key ?? 'Unknown')
      const chunkCount = domainEntry.chunk_count ?? domainEntry.chunks ?? domainEntry.count ?? 0

      return {
        label: `${domainName} chunks`,
        value: String(chunkCount),
      }
    })

    return [
      { label: 'Total employees', value: String(employees.length) },
      { label: 'Pending verification', value: String(pendingEmployees.length) },
      { label: 'Active employees', value: String(activeEmployeesCount) },
      ...domainCards,
    ]
  }, [activeEmployeesCount, employees.length, ingestDomains, pendingEmployees.length])

  async function quickApprove(employeeId) {
    setIsApproving(true)

    try {
      await verifyEmployee(employeeId, { refreshData: true })
      await refresh()
    } finally {
      setIsApproving(false)
    }
  }

  const pendingPreview = normalizeList(pendingEmployees).slice(0, 3)

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-gray-800 bg-gray-900/80 p-6 shadow-2xl shadow-black/20">
        <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Admin control center</p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-50">Operational dashboard</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-400">
          Manage corporate access workflows, employee onboarding, and domain-aware permissions from a single place.
        </p>
      </section>

      {isLoading ? (
        <div className="flex min-h-48 items-center justify-center rounded-2xl border border-gray-800 bg-gray-900">
          <LoadingSpinner label="Loading dashboard metrics" />
        </div>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {statsCards.map((card) => (
              <article key={card.label} className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-gray-500">{card.label}</p>
                <p className="mt-3 text-3xl font-semibold text-gray-100">{card.value}</p>
              </article>
            ))}
          </section>

          {ingestError ? <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">{ingestError}</p> : null}

          <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
            <h2 className="text-lg font-semibold text-gray-100">Quick actions</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/admin/register"
                className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                Register Employee
              </Link>
              <Link
                to="/admin/employees?tab=pending"
                className="rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-100 transition hover:bg-amber-500/20"
              >
                View Pending ({pendingEmployees.length})
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-gray-100">Recent pending employees</h2>
              <Link to="/admin/employees?tab=pending" className="text-sm font-medium text-indigo-300 hover:text-indigo-200">
                View all
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {pendingPreview.length ? (
                pendingPreview.map((employee) => {
                  const id = employee.id ?? employee.employee_id ?? employee.username
                  const name = employee.full_name ?? employee.name ?? employee.username ?? 'Unnamed employee'

                  return (
                    <article key={id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-800 bg-gray-950/70 p-4">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-100">{name}</h3>
                        <p className="mt-1 text-xs text-gray-400">{employee.email ?? employee.username ?? 'No contact'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void quickApprove(id)}
                        disabled={isApproving}
                        className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Quick approve
                      </button>
                    </article>
                  )
                })
              ) : (
                <div className="rounded-xl border border-dashed border-gray-700 bg-gray-950/60 p-6 text-sm text-gray-400">
                  No pending approvals right now.
                </div>
              )}
            </div>
          </section>
        </>
      )}

      <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
        <h2 className="text-lg font-semibold text-gray-100">Document ingestion</h2>
        <p className="mt-1 text-sm text-gray-400">Manage domain files and ingestion runs for HR, Legal, Finance, and Engineering knowledge bases.</p>
        <Link
          to="/admin/ingest"
          className="mt-4 inline-flex rounded-full border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-sm font-semibold text-sky-100 transition hover:bg-sky-500/20"
        >
          Open ingestion center
        </Link>
      </section>
    </div>
  )
}