import type { HomeRoute } from '../../services/homeRoutes'

const titles: Record<Exclude<HomeRoute['view'], 'list' | 'template'>, string> = {
  profile: 'Meu perfil',
  templates: 'Modelos',
  brands: 'Marcas de produtos',
  'list-categories': 'Categorias de listas',
  categories: 'Categorias de itens',
  dashboard: 'Visão geral',
  completed: 'Listas finalizadas',
  archived: 'Listas arquivadas',
}

export function screenTitle(view: HomeRoute['view'], itemName?: string) {
  return view === 'list' || view === 'template' ? itemName : titles[view]
}

interface HomeHeaderProps {
  title?: string
  userName: string
  leaving: boolean
  logoutError: string
  onSignOut: () => void
}

export function HomeHeader({ title, userName, leaving, logoutError, onSignOut }: HomeHeaderProps) {
  return (
    <header className="hidden min-h-20 flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-5 py-4 sm:px-8 lg:flex xl:px-10">
      <p className="hidden text-sm text-slate-500 sm:block">
        Meu espaço{' '}
        <span className="mx-2 text-slate-300" aria-hidden="true">
          /
        </span>{' '}
        <span className="font-medium text-slate-800">{title}</span>
      </p>
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:ml-auto">
        <span className="inline-flex min-w-0 max-w-full items-center gap-3 text-sm font-medium text-slate-700">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800" aria-hidden="true">
            {userName.trim().charAt(0).toLocaleUpperCase('pt-BR')}
          </span>
          <span className="min-w-0 [overflow-wrap:anywhere]">
            Olá, {userName}
          </span>
        </span>
        <button
          type="button"
          disabled={leaving}
          onClick={onSignOut}
          className="min-h-11 shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-wait disabled:opacity-60"
        >
          {leaving ? 'Saindo…' : 'Sair'}
        </button>
        {logoutError && (
          <p role="alert" className="page-feedback w-full text-sm text-red-700">
            {logoutError}
          </p>
        )}
      </div>
    </header>
  )
}
