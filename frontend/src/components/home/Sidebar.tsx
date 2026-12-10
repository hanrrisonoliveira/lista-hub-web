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
    <aside className="workspace-sidebar scrollbar-hidden flex h-full flex-col overflow-y-auto border-r border-line bg-surface p-5 text-ink lg:sticky lg:top-0 lg:h-dvh lg:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-on-primary">
          <Icon name="basket" className="size-5" />
        </span>
        <span className="font-display text-2xl font-extrabold tracking-tight">
          Lista<span className="text-primary">Hub</span>
        </span>
        {onClose && (
          <button
            type="button"
            className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-canvas hover:text-ink"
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
        className="sidebar-profile mt-6 flex shrink-0 items-center gap-3 rounded-2xl border border-line p-3 transition-[background-color,border-color,transform] duration-160 hover:bg-canvas motion-safe:active:scale-[0.98] motion-reduce:transition-none"
      >
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-extrabold text-accent-ink">{initials}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold" title={userName}>{userName || 'Sua conta'}</span>
          <span className="mt-0.5 block text-xs text-muted">Meu perfil · dados e segurança</span>
        </span>
        <Icon name="chevron-right" className="size-4 text-muted" />
      </Link>
      <nav aria-label="Navegação principal" className="mt-7">
        <p className="sidebar-label">Planejamento</p>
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
          <span className="ml-auto nav-count">
            {templateCount}
          </span>
        </button>
        <div className="mb-2 mt-6 flex items-center justify-between">
          <h2 className="sidebar-label">Minhas listas</h2>
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-xl text-primary hover:bg-primary-soft"
            aria-label="Criar nova lista"
            onClick={onCreate}
          >
            <Icon name="plus" />
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <section aria-label="Listas em andamento" className="mb-2">
            <h3 className="flex min-h-11 items-center gap-3 px-3 py-3 text-sm font-semibold text-muted">
              <Icon name="basket" />
              <span className="min-w-0 flex-1">Listas em andamento</span>
              <span className="shrink-0 nav-count">
                {menuLists.length}
              </span>
            </h3>
            {menuLists.length === 0 && (
              <div className="py-2">
                <p className="px-3 text-xs text-muted">Nenhuma lista em andamento</p>
                <button
                  type="button"
                  onClick={onCreate}
                  className="nav-item mt-2 font-semibold text-primary"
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
                  className={`size-2 shrink-0 rounded-full ${list.id === selectedId ? 'bg-primary' : 'bg-slate-300'}`}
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
              <span className="shrink-0 nav-count">
                {lists.filter((list) => listStatus(list) === status).length}
              </span>
            </button>
          ))}
        </div>
        <h2 className="sidebar-label mt-7">Cadastros de listas</h2>
        <button
          type="button"
          onClick={onSelectListCategories}
          aria-current={isListCategories ? 'page' : undefined}
          className="nav-item mt-3"
        >
          <Icon name="list" />
          Categorias de listas
        </button>
        <h2 className="sidebar-label mt-7">Cadastros de produtos</h2>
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
    </aside>
  )
}
