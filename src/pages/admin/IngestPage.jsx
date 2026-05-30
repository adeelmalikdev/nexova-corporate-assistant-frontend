import { useEffect, useMemo, useState } from 'react'
import { getIngestStatus, ingestDocumentWithProgress } from '../../api/client.js'
import { LoadingSpinner } from '../../components/shared/LoadingSpinner.jsx'
import { useAuth } from '../../context/useAuth.js'

const DEFAULT_DOMAINS = ['hr', 'legal', 'finance', 'engineering']

function extractDomainMap(payload) {
  const source = payload?.domains ?? payload?.stats ?? payload?.status ?? payload?.data ?? payload

  if (Array.isArray(source)) {
    return source.reduce((acc, entry) => {
      const key = String(entry.domain ?? entry.name ?? entry.key ?? '').toLowerCase()
      if (key) {
        acc[key] = entry
      }
      return acc
    }, {})
  }

  if (source && typeof source === 'object') {
    return Object.entries(source).reduce((acc, [key, value]) => {
      acc[String(key).toLowerCase()] = value ?? {}
      return acc
    }, {})
  }

  return {}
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

export function IngestPage() {
  const { token } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusMap, setStatusMap] = useState({})
  const [forms, setForms] = useState({})
  const [progressMap, setProgressMap] = useState({})
  const [isUploadingMap, setIsUploadingMap] = useState({})
  const [logsMap, setLogsMap] = useState({})

  const domains = useMemo(() => {
    const keys = Object.keys(statusMap)

    if (!keys.length) {
      return DEFAULT_DOMAINS
    }

    const merged = Array.from(new Set([...DEFAULT_DOMAINS, ...keys]))
    return merged
  }, [statusMap])

  useEffect(() => {
    let active = true

    async function loadStatus() {
      if (!token) {
        return
      }

      setIsLoading(true)
      setError('')

      try {
        const response = await getIngestStatus(token)

        if (!active) {
          return
        }

        setStatusMap(extractDomainMap(response))
      } catch (caughtError) {
        if (!active) {
          return
        }

        setError(caughtError?.message ?? 'Failed to load ingestion status.')
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadStatus()

    return () => {
      active = false
    }
  }, [token])

  function getDomainForm(domain) {
    return (
      forms[domain] ?? {
        file: null,
        version: '',
        effective_date: '',
      }
    )
  }

  function updateDomainForm(domain, patch) {
    setForms((current) => ({
      ...current,
      [domain]: {
        ...getDomainForm(domain),
        ...patch,
      },
    }))
  }

  async function refreshStatus() {
    if (!token) {
      return
    }

    const response = await getIngestStatus(token)
    setStatusMap(extractDomainMap(response))
  }

  async function handleUpload(domain) {
    const form = getDomainForm(domain)

    if (!form.file || !form.version || !form.effective_date) {
      setError(`Please provide file, version, and effective date for ${domain}.`)
      return
    }

    setError('')
    setIsUploadingMap((current) => ({ ...current, [domain]: true }))
    setProgressMap((current) => ({ ...current, [domain]: 0 }))

    try {
      const response = await ingestDocumentWithProgress(
        token,
        form.file,
        domain,
        form.version,
        form.effective_date,
        (percent) => {
          setProgressMap((current) => ({ ...current, [domain]: percent }))
        },
      )

      const logEntry = {
        id: `${Date.now()}-${domain}`,
        fileName: form.file.name,
        version: form.version,
        effectiveDate: form.effective_date,
        timestamp: new Date().toISOString(),
        result: response?.message ?? 'Ingestion complete',
      }

      setLogsMap((current) => {
        const next = [logEntry, ...(current[domain] ?? [])].slice(0, 5)
        return { ...current, [domain]: next }
      })

      updateDomainForm(domain, { file: null, version: '', effective_date: '' })
      await refreshStatus()
    } catch (caughtError) {
      setError(caughtError?.message ?? `Ingestion failed for ${domain}.`)
    } finally {
      setIsUploadingMap((current) => ({ ...current, [domain]: false }))
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-gray-800 bg-gray-900/80 p-6 shadow-2xl shadow-black/20">
        <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Admin ingestion</p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-50">Document ingestion center</h1>
        <p className="mt-2 text-sm text-gray-400">
          Upload new policy and handbook PDFs by domain, track current chunk counts, and review recent ingestion activity.
        </p>
      </section>

      {error ? <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p> : null}

      {isLoading ? (
        <div className="flex min-h-48 items-center justify-center rounded-2xl border border-gray-800 bg-gray-900">
          <LoadingSpinner label="Loading ingestion status" />
        </div>
      ) : (
        <section className="grid gap-5 xl:grid-cols-2">
          {domains.map((domain) => {
            const form = getDomainForm(domain)
            const status = statusMap[domain] ?? {}
            const chunkCount = status.chunk_count ?? status.chunks ?? status.count ?? 0
            const lastIngested = status.last_ingested_at ?? status.last_ingested ?? status.last_updated_at ?? null
            const progress = progressMap[domain] ?? 0
            const isUploading = Boolean(isUploadingMap[domain])
            const logs = logsMap[domain] ?? []

            return (
              <article key={domain} className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold capitalize text-gray-100">{domain}</h2>
                    <p className="mt-1 text-sm text-gray-400">Current chunks: {chunkCount}</p>
                    <p className="mt-1 text-xs text-gray-500">Last ingested: {formatDate(lastIngested)}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <label className="block space-y-2 text-sm text-gray-300">
                    <span>PDF file</span>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(event) => updateDomainForm(domain, { file: event.target.files?.[0] ?? null })}
                      className="block w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100"
                    />
                  </label>

                  <label className="block space-y-2 text-sm text-gray-300">
                    <span>Version</span>
                    <input
                      type="text"
                      value={form.version}
                      onChange={(event) => updateDomainForm(domain, { version: event.target.value })}
                      placeholder="v1.0"
                      className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
                    />
                  </label>

                  <label className="block space-y-2 text-sm text-gray-300">
                    <span>Effective date</span>
                    <input
                      type="date"
                      value={form.effective_date}
                      onChange={(event) => updateDomainForm(domain, { effective_date: event.target.value })}
                      className="w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-gray-100 outline-none focus:border-indigo-500/70"
                    />
                  </label>

                  {isUploading ? (
                    <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-sm text-sky-100">
                      Uploading: {progress}%
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => void handleUpload(domain)}
                    disabled={isUploading}
                    className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isUploading ? 'Uploading...' : 'Upload'}
                  </button>
                </div>

                <div className="mt-5 rounded-xl border border-gray-800 bg-gray-950/60 p-3">
                  <h3 className="text-sm font-semibold text-gray-200">Recent ingestion log</h3>
                  <div className="mt-3 space-y-2">
                    {logs.length ? (
                      logs.map((entry) => (
                        <div key={entry.id} className="rounded-lg border border-gray-800 bg-gray-900/70 p-2 text-xs text-gray-300">
                          <p className="font-medium text-gray-100">{entry.fileName}</p>
                          <p className="mt-1 text-gray-400">Version {entry.version} · Effective {entry.effectiveDate}</p>
                          <p className="mt-1 text-gray-500">{formatDate(entry.timestamp)}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-500">No uploads in this session.</p>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
