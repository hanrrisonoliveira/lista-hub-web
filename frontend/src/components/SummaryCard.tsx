import { Icon } from './Icon'

interface SummaryCardProps {
  label: string
  value: string
  detail: string
  variant: 'items' | 'purchased' | 'total' | 'overBudget'
}

const themes = {
  items: { background: 'bg-brand-50 text-brand-700', icon: 'basket' as const },
  purchased: { background: 'bg-slate-100 text-slate-700', icon: 'check' as const },
  total: { background: 'bg-accent-soft text-accent-ink', icon: 'wallet' as const },
  overBudget: { background: 'bg-amber-50 text-amber-900', icon: 'wallet' as const },
}

export function SummaryCard({ label, value, detail, variant }: SummaryCardProps) {
  const theme = themes[variant]

  return (
    <div className="summary-card min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="summary-card-content flex flex-row-reverse items-start gap-4">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${theme.background}`}
        >
          <Icon name={theme.icon} />
        </span>
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="summary-card-value mt-3 font-bold tracking-tight text-slate-900">{value}</p>
          <p className="mt-2 text-xs leading-5 text-slate-600">{detail}</p>
        </div>
      </div>
    </div>
  )
}
