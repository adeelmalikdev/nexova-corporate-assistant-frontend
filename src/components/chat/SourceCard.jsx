import { useMemo, useState } from 'react'
import { DomainBadge } from '../shared/DomainBadge.jsx'

function normalizeList(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean)
  }

  return []
}

function normalizeScore(source) {
  const raw = source?.rerank_score ?? source?.similarity_score ?? 0
  const numeric = Number(raw)

  if (!Number.isFinite(numeric)) {
    return 0
  }

  if (numeric > 1) {
    return Math.max(0, Math.min(1, numeric / 100))
  }

  return Math.max(0, Math.min(1, numeric))
}

function scoreColor(score) {
  if (score > 0.7) {
    return 'bg-green-500'
  }

  if (score >= 0.5) {
    return 'bg-yellow-500'
  }

  return 'bg-rose-500'
}

function readFilename(source, index) {
  return (
    source?.filename ??
    source?.file_name ??
    source?.metadata?.filename ??
    source?.title ??
    source?.name ??
    `Document ${index + 1}`
  )
}

function readPage(source) {
  return source?.page ?? source?.page_number ?? source?.metadata?.page ?? null
}

export function SourceCard({ sources }) {
  const [showAll, setShowAll] = useState(false)
  const items = useMemo(() => normalizeList(sources), [sources])

  if (!items.length) {
    return null
  }

  const visibleItems = showAll ? items : items.slice(0, 3)
  const remainingCount = Math.max(0, items.length - 3)

  return (
    <section className="space-y-2">
      {visibleItems.map((source, index) => {
        const domain = source?.domain ?? source?.metadata?.domain ?? ''
        const filename = readFilename(source, index)
        const page = readPage(source)
        const score = normalizeScore(source)
        const scorePercent = Math.round(score * 100)

        return (
          <article key={source?.id ?? `${filename}-${index}`} className="rounded-2xl border border-gray-800 bg-gray-900 p-3">
            <div className="flex items-center justify-between gap-2">
              <DomainBadge domain={domain || 'unknown'} size="sm" />
              <span className="text-xs text-gray-400">{page != null ? `Page ${page}` : 'Page -'}</span>
            </div>

            <p className="mt-2 truncate text-sm font-medium text-gray-100" title={filename}>
              {filename}
            </p>

            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-800">
                <div className={`h-full rounded-full ${scoreColor(score)}`} style={{ width: `${scorePercent}%` }} />
              </div>
              <span className="text-xs font-medium text-gray-300">{scorePercent}%</span>
            </div>
          </article>
        )
      })}

      {remainingCount > 0 ? (
        <button
          type="button"
          onClick={() => setShowAll((current) => !current)}
          className="text-xs font-medium text-indigo-300 transition hover:text-indigo-200"
        >
          {showAll ? 'Show less' : `Show ${remainingCount} more`}
        </button>
      ) : null}
    </section>
  )
}