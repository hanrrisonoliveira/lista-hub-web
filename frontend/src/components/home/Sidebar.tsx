import type { ShoppingList } from '../../types/shopping'
import { listSummary } from '../../services/purchaseQuantity'
import { listStatus } from '../../services/listLifecycle'
import { Icon } from '../Icon'
import { Link } from 'react-router-dom'

export interface SidebarProps {
  userName: string
  lists: ShoppingList[]
  selectedId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  onClose?: () => void
  isTemplate: boolean
  templateCount: number
  onSelectTemplate: () => void
  isDashboard: boolean
  historyView: 'completed' | 'archived' | null
  onSelectHistory: (view: 'completed' | 'archived') => void
  onSelectDashboard: () => void
  isCategories: boolean
  isListCategories: boolean
  onSelectListCategories: () => void
  onSelectCategories: () => void
  isBrands: boolean
  onSelectBrands: () => void
  isProfile: boolean
}

export function Sidebar({
  userName,
  lists,
  selectedId,
  onSelect,
  onCreate,
  onClose,
  isTemplate,
  templateCount,
  onSelectTemplate,
  isDashboard,
  historyView,
  onSelectHistory,
  onSelectDashboard,
  isCategories,
  isListCategories,
  onSelectListCategories,
  onSelectCategories,
  isBrands,
  onSelectBrands,
  isProfile,
}: SidebarProps) {
  const names = userName.trim().split(/\s+/).filter(Boolean)
  const menuLists = lists.filter((list) => listStatus(list) === 'active')
  const initials = [names[0], ...(names.length > 1 ? [names.at(-1)] : [])]
    .map((name) => Array.from(name ?? '')[0] ?? '')
    .join('').toLocaleUpperCase('pt-BR') || 'U'

  return (
    <aside className="workspace-sidebar scrollbar-hidden flex h-full flex-col overflow-y-auto bg-navigation p-5 text-white lg:sticky lg:top-0 lg:h-dvh lg:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-navigation">
          <Icon name="basket" className="size-6" />
        </span>
        <span className="text-2xl font-extrabold tracking-tight">
          Lista
          <span className="text-white">
            Hub<span className="text-accent">.</span>
          </span>
        </span>
        {onClose && (
          <button
            type="button"
            className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Fechar menu"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      <Link
        to="/perfil"
        onClick={onClose}
        aria-current={isProfile ? 'page' : undefined}
        className="sidebar-profile group mt-7 block shrink-0 rounded-2xl border border-white/15 bg-linear-to-br from-white/10 to-white/3 p-4 transition-[background-color,border-color,box-shadow,transform] duration-160 hover:border-accent/50 hover:bg-white/5 motion-safe:active:scale-[0.98] motion-reduce:transition-none"
      >
        <span className="mb-3 block text-[11px] font-bold tracking-[0.14em] text-slate-300">MINHA CONTA</span>
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-extrabold text-accent-ink ring-4 ring-white/5">{initials}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-white" title={userName}>{userName || 'Sua conta'}</span>
            <span className="mt-0.5 block text-xs text-slate-300">Dados e segurança</span>
          </span>
        </span>
        <span className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs font-semibold text-accent">
          Meu perfil
          <Icon name="chevron-right" className="size-4" />
        </span>
      </Link>
      <nav aria-label="Navegação principal" className="mt-7">
        <p className="text-xs font-semibold tracking-widest text-slate-400">PLANEJAMENTO</p>
        <button
          type="button"
          onClick={onSelectDashboard}
          aria-current={isDashboard ? 'page' : undefined}
          className="nav-item mt-3"
        >
          <Icon name="list" />
          Visão geral
        </button>
        <button
          type="button"
          onClick={onSelectTemplate}
          aria-current={isTemplate ? 'page' : undefined}
          className="nav-item mt-2"
        >
          <Icon name="basket" />
          <span>Modelo mensal</span>
          <span className="ml-auto rounded-md bg-white/10 px-2 py-0.5 text-xs text-white">
            {templateCount}
          </span>
        </button>
        <div className="mb-2 mt-6 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-widest text-slate-400">
            MINHAS LISTAS
          </h2>
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-xl text-accent hover:bg-white/10 hover:text-amber-300"
            aria-label="Criar nova lista"
            onClick={onCreate}
          >
            <Icon name="plus" />
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <section aria-label="Listas em andamento" className="mb-2">
            <h3 className="flex min-h-11 items-center gap-3 px-3 py-3 text-sm font-semibold text-slate-300">
              <Icon name="basket" />
              <span className="min-w-0 flex-1">Listas em andamento</span>
              <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-xs text-white">
                {menuLists.length}
              </span>
            </h3>
            {menuLists.length === 0 && (
              <div className="py-2">
                <p className="px-3 text-xs text-slate-300">Nenhuma lista em andamento</p>
                <button
                  type="button"
                  onClick={onCreate}
                  className="nav-item mt-2 font-semibold text-accent"
                >
                  <Icon name="plus" className="size-4" />
                  Criar lista
                </button>
              </div>
            )}
            {menuLists.map((list) => (
              <button
                type="button"
                key={list.id}
                aria-current={!isTemplate && list.id === selectedId ? 'page' : undefined}
                onClick={() => onSelect(list.id)}
                className="nav-item pl-5"
              >
                <span
                  className={`size-2 shrink-0 rounded-full ${list.id === selectedId ? 'bg-accent' : 'bg-slate-400'}`}
                  aria-hidden="true"
                />
                <span className="min-w-0 [overflow-wrap:anywhere]">{list.name}</span>
                <span className="ml-auto pl-2 text-xs">{listSummary(list).itemCount}</span>
              </button>
            ))}
          </section>
          {(['completed', 'archived'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => onSelectHistory(status)}
              aria-current={historyView === status ? 'page' : undefined}
              className="nav-item"
            >
              <Icon name={status === 'completed' ? 'check' : 'archive'} />
              <span className="min-w-0 flex-1">{status === 'completed' ? 'Listas finalizadas' : 'Listas arquivadas'}</span>
              <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-xs text-white">
                {lists.filter((list) => listStatus(list) === status).length}
              </span>
            </button>
          ))}
        </div>
        <h2 className="mt-7 text-xs font-semibold tracking-widest text-slate-400">CADASTROS DE LISTAS</h2>
        <button
          type="button"
          onClick={onSelectListCategories}
          aria-current={isListCategories ? 'page' : undefined}
          className="nav-item mt-3"
        >
          <Icon name="list" />
          Categorias de listas
        </button>
        <h2 className="mt-7 text-xs font-semibold tracking-widest text-slate-400">CADASTROS DE PRODUTOS</h2>
        <button
          type="button"
          onClick={onSelectCategories}
          aria-current={isCategories ? 'page' : undefined}
          className="nav-item mt-3"
        >
          <Icon name="edit" />
          Categorias de produtos
        </button>
        <button
          type="button"
          onClick={onSelectBrands}
          aria-current={isBrands ? 'page' : undefined}
          className="nav-item mt-2"
        >
          <Icon name="list" />
          Marcas de produtos
        </button>
      </nav>
      <div className="mt-auto pt-8">
        <div className="rounded-2xl border border-white/10 p-4">
          <Icon name="wallet" className="mb-3 text-accent" />
          <p className="text-sm font-semibold leading-6 text-white">
            Menos esquecimentos.
            <br />
            Mais tranquilidade.
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-300">
            Uma boa compra começa com uma boa lista.
          </p>
          <div className="mt-4 h-1 w-8 rounded-full bg-accent" />
        </div>
        <p className="mt-4 text-xs text-slate-400">Uma lista para cada momento.</p>
      </div>
    </aside>
  )
}
