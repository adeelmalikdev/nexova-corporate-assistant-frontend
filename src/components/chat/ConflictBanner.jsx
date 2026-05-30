import { useMemo, useState } from 'react'

function normalizeConflicts(conflicts) {
  if (Array.isArray(conflicts)) {
    return conflicts.filter(Boolean).map((item) => String(item))
  }

  return []
}

export function ConflictBanner({ conflicts }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isFlagged, setIsFlagged] = useState(false)
  const items = useMemo(() => normalizeConflicts(conflicts), [conflicts])

  if (!items.length) {
    return null
  }

  function handleFlag() {
    console.log('Human review flagged for conflicts', items)
    setIsFlagged(true)
  }

  return (
    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-100">
      <p className="text-sm font-semibold">⚠ Conflicts detected across domain sources</p>

      <button
        type="button"
        onClick={() => setIsExpanded((current) => !current)}
        className="mt-2 text-xs font-medium text-amber-200 underline-offset-2 transition hover:underline"
      >
        {isExpanded ? 'Hide conflict details' : `Show conflict details (${items.length})`}
      </button>

      {isExpanded ? (
        <ul className="mt-2 space-y-1 text-sm text-amber-50/90">
          {items.map((entry, index) => (
            <li key={`${entry}-${index}`}>• {entry}</li>
          ))}
        </ul>
      ) : null}

      <button
        type="button"
        onClick={handleFlag}
        disabled={isFlagged}
        className="mt-3 inline-flex rounded-full border border-amber-300/40 bg-amber-200/10 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-200/20 disabled:cursor-not-allowed disabled:opacity-80"
      >
        {isFlagged ? 'Flagged ✓' : 'Flag for Human Review'}
      </button>
    </div>
  )
}