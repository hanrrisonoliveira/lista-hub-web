import { Icon } from './Icon'

interface SummaryCardProps {
  label: string
  value: string
  detail: string
  variant: 'items' | 'purchased' | 'total'
}

const themes = {
  items: { background: 'bg-slate-100 text-slate-600', icon: 'basket' as const },
  purchased: { background: 'bg-sage-50 text-sage-700', icon: 'check' as const },
  total: { background: 'bg-slate-100 text-slate-600', icon: 'wallet' as const },
}

export function SummaryCard({ label, value, detail, variant }: SummaryCardProps) {
  const theme = themes[variant]

  return (
    <div className="summary-card min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="summary-card-content flex items-center gap-4">
        <span
          className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${theme.background}`}
        >
          <Icon name={theme.icon} className="size-6" />
        </span>
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="summary-card-value mt-1 font-bold tracking-tight text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-600">{detail}</p>
        </div>
      </div>
    </div>
  )
}
