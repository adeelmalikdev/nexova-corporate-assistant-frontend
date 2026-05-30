export function LoadingSpinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center gap-3 text-sm text-gray-300">
      <span className="inline-flex h-5 w-5 animate-spin rounded-full border-2 border-gray-700 border-t-indigo-500" />
      <span>{label}</span>
    </div>
  )
}