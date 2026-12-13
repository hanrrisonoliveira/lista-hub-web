interface ChecklistSummaryProps {
  done: number
  count: number
}

export function ChecklistSummary({ done, count }: ChecklistSummaryProps) {
  const progress = count ? Math.round((done / count) * 100) : 0

  return (
    <section aria-labelledby="checklist-summary-title" className="rounded-2xl bg-navigation p-5 text-white sm:p-6">
      <h2 id="checklist-summary-title" className="font-sans text-sm font-semibold text-slate-200">Progresso</h2>
      <p className="mt-1 font-display text-4xl font-extrabold tracking-tight tabular-nums">
        {done} de {count}
        <span className="ml-2 font-sans text-sm font-normal text-slate-300">{count === 1 ? 'item feito' : 'itens feitos'}</span>
      </p>
      <div
        role="progressbar"
        aria-label="Itens feitos"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-4 h-2 overflow-hidden rounded-full bg-white/15"
      >
        <div className="progress-fill h-full rounded-full bg-accent" style={{ width: `${progress}%` }} />
      </div>
    </section>
  )
}
