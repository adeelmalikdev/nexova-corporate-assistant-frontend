export function PendingList({ employees = [], onVerify, onDeactivate }) {
  return (
    <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-100">Pending approvals</h3>
          <p className="mt-1 text-sm text-gray-400">Verify or deactivate employees waiting in the workflow.</p>
        </div>
        <span className="rounded-full border border-gray-700 px-2.5 py-1 text-[11px] text-gray-300">
          {employees.length}
        </span>
      </div>

      <div className="space-y-3">
        {employees.length ? (
          employees.map((employee) => {
            const id = employee.id ?? employee.employee_id ?? employee.username
            const name = employee.full_name ?? employee.name ?? employee.username ?? 'Unnamed employee'

            return (
              <div key={id} className="rounded-xl border border-gray-800/70 bg-gray-950/70 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-medium text-gray-100">{name}</h4>
                    <p className="mt-1 text-xs text-gray-400">{employee.email ?? employee.username ?? 'No contact info'}</p>
                  </div>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200">
                    Pending
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onVerify?.(id)}
                    className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeactivate?.(id)}
                    className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                  >
                    Deactivate
                  </button>
                </div>
              </div>
            )
          })
        ) : (
          <div className="rounded-xl border border-dashed border-gray-800 bg-gray-950/60 px-4 py-8 text-center text-sm text-gray-400">
            No pending employees found.
          </div>
        )}
      </div>
    </section>
  )
}