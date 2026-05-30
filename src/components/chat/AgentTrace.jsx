import { useMemo, useState } from 'react'
import { DomainBadge } from '../shared/DomainBadge.jsx'

function normalizeList(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean)
  }

  return []
}

function normalizeConfidence(value) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return 0
  }

  if (numeric > 1) {
    return Math.max(0, Math.min(100, numeric))
  }

  return Math.max(0, Math.min(100, numeric * 100))
}

function confidenceState(confidence) {
  if (confidence >= 70) {
    return {
      label: 'High',
      barClass: 'bg-green-500',
      textClass: 'text-green-300',
    }
  }

  if (confidence >= 50) {
    return {
      label: 'Medium',
      barClass: 'bg-yellow-500',
      textClass: 'text-yellow-300',
    }
  }

  return {
    label: 'Low',
    barClass: 'bg-rose-500',
    textClass: 'text-rose-300',
  }
}

export function AgentTrace({
  domains_consulted,
  domains_classified,
  query_variants,
  confidence,
  requires_human_review,
  permission_denied,
  original_query,
  rewritten_query,
  synthesis_used,
  response_time_ms,
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [showAllVariants, setShowAllVariants] = useState(false)

  const consultedDomains = useMemo(() => normalizeList(domains_consulted), [domains_consulted])
  const classifiedDomains = useMemo(() => normalizeList(domains_classified), [domains_classified])
  const deniedDomains = useMemo(() => normalizeList(permission_denied), [permission_denied])
  const variants = useMemo(() => normalizeList(query_variants), [query_variants])

  const confidencePercent = normalizeConfidence(confidence)
  const confidenceMeta = confidenceState(confidencePercent)

  if (!consultedDomains.length && !classifiedDomains.length && !variants.length) {
    return null
  }

  const visibleVariants = showAllVariants ? variants : variants.slice(0, 2)
  const remainingVariantsCount = Math.max(0, variants.length - 2)

  return (
    <section className="rounded-2xl border border-gray-800 bg-gray-900/90 p-4">
      <button
        type="button"
        onClick={() => setIsExpanded((current) => !current)}
        className="flex w-full flex-col gap-3 text-left"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-gray-200">
            <span className="font-medium">Agents consulted:</span>
            <div className="flex flex-wrap gap-1.5">
              {consultedDomains.length
                ? consultedDomains.map((domain) => <DomainBadge key={domain} domain={domain} size="sm" />)
                : <span className="text-xs text-gray-500">None</span>}
            </div>
          </div>

          <span className="text-sm text-gray-400">{isExpanded ? '▾' : '▸'}</span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-800">
          <div
            className={`h-full rounded-full transition-all ${confidenceMeta.barClass}`}
            style={{ width: `${confidencePercent}%` }}
          />
        </div>

        {requires_human_review ? (
          <span className="inline-flex w-fit items-center rounded-full border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200">
            ⚠ Human Review Recommended
          </span>
        ) : null}

        {permission_denied.length ? (
          <span className="inline-flex w-fit items-center rounded-full border border-gray-600 bg-gray-800 px-2.5 py-1 text-xs font-medium text-gray-300">
            <span aria-hidden="true" className="mr-1">
              🔒
            </span>
            Domain access restricted
          </span>
        ) : null}
      </button>

      <div
        className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-4 space-y-4 border-t border-gray-800 pt-4">
            <section className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Query Processing</h4>
              {original_query ? <p className="text-sm text-gray-300">Original: {original_query}</p> : null}
              {rewritten_query && rewritten_query !== original_query ? (
                <p className="text-sm text-gray-200">Rewritten: {rewritten_query}</p>
              ) : null}

              {variants.length ? (
                <div className="space-y-2">
                  <p className="text-xs text-gray-400">Expanded variants</p>
                  <div className="flex flex-wrap gap-1.5">
                    {visibleVariants.map((variant, index) => (
                      <span
                        key={`${variant}-${index}`}
                        className="rounded-full border border-gray-700 bg-gray-950 px-2.5 py-1 text-xs text-gray-300"
                      >
                        {variant}
                      </span>
                    ))}
                  </div>

                  {remainingVariantsCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllVariants((current) => !current)}
                      className="text-xs font-medium text-indigo-300 transition hover:text-indigo-200"
                    >
                      {showAllVariants ? 'Show less variants' : `Show ${remainingVariantsCount} more`}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </section>

            <section className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Domain Routing</h4>
              <div className="flex flex-wrap gap-1.5">
                {classifiedDomains.length
                  ? classifiedDomains.map((domain) => <DomainBadge key={domain} domain={domain} size="sm" />)
                  : <span className="text-xs text-gray-500">No domains detected</span>}
              </div>

              {deniedDomains.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {deniedDomains.map((domain) => (
                    <span
                      key={domain}
                      className="inline-flex items-center gap-1 rounded-full border border-gray-600 bg-gray-800 px-2.5 py-1 text-xs uppercase text-gray-300"
                    >
                      <span aria-hidden="true">🔒</span>
                      <span>{domain}</span>
                    </span>
                  ))}
                </div>
              ) : null}

              <span
                className={`inline-flex rounded-full border px-2.5 py-1 text-xs ${
                  synthesis_used
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-gray-700 bg-gray-800 text-gray-300'
                }`}
              >
                Synthesis used: {synthesis_used ? 'Yes' : 'No'}
              </span>
            </section>

            <section className="space-y-1">
              <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Confidence</h4>
              <p className={`text-sm font-semibold ${confidenceMeta.textClass}`}>
                {Math.round(confidencePercent)}% ({confidenceMeta.label})
              </p>
            </section>

            {Number.isFinite(Number(response_time_ms)) ? (
              <section className="space-y-1">
                <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Response Time</h4>
                <p className="text-sm font-semibold text-gray-200">{Math.round(Number(response_time_ms))} ms</p>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}