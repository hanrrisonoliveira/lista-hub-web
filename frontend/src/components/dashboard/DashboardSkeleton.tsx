export function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse sm:space-y-8">
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className="surface-panel space-y-5 p-6">
            <div className="h-4 w-2/3 rounded bg-slate-200" />
            <div className="h-9 w-1/2 rounded bg-slate-200" />
            <div className="h-3 w-3/4 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_288px]">
        <div>
          <div className="mb-5 space-y-3">
            <div className="h-6 w-28 rounded bg-slate-200" />
            <div className="h-4 w-2/3 rounded bg-slate-200" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {[0, 1, 2].map((card) => (
              <div key={card} className="surface-panel space-y-5 p-5">
                <div className="size-11 rounded-xl bg-slate-100" />
                <div className="h-5 w-2/3 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
                <div className="h-2 rounded bg-slate-100" />
                <div className="h-11 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
        <div className="surface-panel space-y-5 p-6">
          <div className="size-12 rounded-xl bg-slate-100" />
          <div className="h-6 w-3/4 rounded bg-slate-200" />
          <div className="h-16 rounded bg-slate-100" />
          <div className="h-11 rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}
