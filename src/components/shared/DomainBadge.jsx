const DOMAIN_VARIANTS = {
  hr: 'border-green-200 bg-green-100 text-green-700',
  legal: 'border-yellow-200 bg-yellow-100 text-yellow-700',
  finance: 'border-blue-200 bg-blue-100 text-blue-700',
  engineering: 'border-purple-200 bg-purple-100 text-purple-700',
}

const SIZE_VARIANTS = {
  sm: 'px-2 py-0.5 text-[10px] tracking-[0.14em]',
  md: 'px-2.5 py-1 text-[11px] tracking-[0.18em]',
}

const DISPLAY_NAMES = {
  hr: 'HR',
  legal: 'Legal',
  finance: 'Finance',
  engineering: 'Engineering',
}

export function DomainBadge({ domain, size = 'md', children, className = '' }) {
  const normalizedDomain = String(domain ?? children ?? '').toLowerCase()
  const label = DISPLAY_NAMES[normalizedDomain] ?? String(domain ?? children ?? '')
  const sizeClass = SIZE_VARIANTS[size] ?? SIZE_VARIANTS.md
  const colorClass = DOMAIN_VARIANTS[normalizedDomain] ?? 'border-gray-200 bg-gray-100 text-gray-700'

  return (
    <span className={`inline-flex items-center rounded-full border font-medium uppercase ${sizeClass} ${colorClass} ${className}`}>
      {label}
    </span>
  )
}