import type { ShoppingList } from '../../types/shopping'
import { Icon } from '../Icon'

interface SidebarProps {
  lists: ShoppingList[]
  selectedId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  onClose?: () => void
  isTemplate: boolean
  templateCount: number
  onSelectTemplate: () => void
  isDashboard: boolean
  onSelectDashboard: () => void
  isCategories: boolean
  onSelectCategories: () => void
  isBrands: boolean
  onSelectBrands: () => void
}

export function Sidebar({
  lists,
  selectedId,
  onSelect,
  onCreate,
  onClose,
  isTemplate,
  templateCount,
  onSelectTemplate,
  isDashboard,
  onSelectDashboard,
  isCategories,
  onSelectCategories,
  isBrands,
  onSelectBrands,
}: SidebarProps) {
  return (
    <aside className="workspace-sidebar flex h-full flex-col overflow-y-auto bg-navigation p-5 text-white lg:sticky lg:top-0 lg:h-dvh lg:p-6">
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
      <div className="mt-7 rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="text-sm font-semibold">Meu espaço</p>
        <p className="mt-1 text-xs leading-5 text-slate-300">Planeje hoje. Compre com calma.</p>
      </div>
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
            <span
              className="rounded-md bg-white/10 px-2 py-0.5 tracking-normal text-slate-300"
              aria-label={`${lists.length} listas`}
            >
              {lists.length}
            </span>
          </h2>
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Criar nova lista"
            onClick={onCreate}
          >
            <Icon name="plus" />
          </button>
        </div>
        <div className="flex flex-col gap-1">
          {lists.length === 0 && (
            <div className="px-3 py-2">
              <p className="text-xs text-slate-300">Nenhuma lista criada</p>
              <button
                type="button"
                onClick={onCreate}
                className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-accent hover:bg-white/10"
              >
                <Icon name="plus" className="size-4" />
                Criar lista
              </button>
            </div>
          )}
          {lists.map((list) => (
            <button
              type="button"
              key={list.id}
              aria-current={!isTemplate && list.id === selectedId ? 'page' : undefined}
              onClick={() => onSelect(list.id)}
              className="nav-item"
            >
              <span
                className={`size-2 shrink-0 rounded-full ${list.id === selectedId ? 'bg-accent' : 'bg-slate-400'}`}
                aria-hidden="true"
              />
              <span className="min-w-0 [overflow-wrap:anywhere]">{list.name}</span>
              <span className="ml-auto pl-2 text-xs">{list.items.length}</span>
            </button>
          ))}
        </div>
        <h2 className="mt-7 text-xs font-semibold tracking-widest text-slate-400">CADASTROS</h2>
        <button
          type="button"
          onClick={onSelectCategories}
          aria-current={isCategories ? 'page' : undefined}
          className="nav-item mt-3"
        >
          <Icon name="edit" />
          Categorias
        </button>
        <button
          type="button"
          onClick={onSelectBrands}
          aria-current={isBrands ? 'page' : undefined}
          className="nav-item mt-2"
        >
          <Icon name="list" />
          Marcas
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
