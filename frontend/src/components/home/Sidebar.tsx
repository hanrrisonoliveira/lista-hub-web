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
    <aside className="scrollbar-hidden flex h-full flex-col overflow-y-auto border-r border-slate-200 bg-white p-5 lg:sticky lg:top-0 lg:h-dvh lg:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-sage-700 text-white">
          <Icon name="basket" className="size-6" />
        </span>
        <span className="text-2xl font-extrabold tracking-tight">
          Lista
          <span className="text-sage-700">
            Hub<span className="text-sage-700">.</span>
          </span>
        </span>
        {onClose && (
          <button
            type="button"
            className="icon-button ml-auto"
            aria-label="Fechar menu"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      <div className="mt-8 rounded-xl bg-slate-50 p-3">
        <p className="text-sm font-semibold">Meu espaço</p>
        <p className="mt-1 text-xs text-slate-600">Um pouco mais de organização.</p>
      </div>
      <nav aria-label="Navegação principal" className="mt-8">
        <p className="text-[11px] font-bold tracking-[0.14em] text-slate-500">MEU PLANEJAMENTO</p>
        <button
          type="button"
          onClick={onSelectDashboard}
          aria-current={isDashboard ? 'page' : undefined}
          className={`mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${isDashboard ? 'bg-sage-100 text-sage-900' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <Icon name="list" />
          Dashboard
        </button>
        <button
          type="button"
          onClick={onSelectTemplate}
          aria-current={isTemplate ? 'page' : undefined}
          className={`mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${isTemplate ? 'bg-sage-100 text-sage-900' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <Icon name="basket" />
          <span>Lista padrão mensal</span>
          <span className="ml-auto rounded-md bg-slate-50 px-2 py-0.5 text-xs">
            {templateCount}
          </span>
        </button>
        <div className="mb-2 mt-8 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-slate-500">
            MINHAS LISTAS
            <span
              className="rounded-md bg-slate-100 px-2 py-0.5 tracking-normal"
              aria-label={`${lists.length} listas`}
            >
              {lists.length}
            </span>
          </h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Criar nova lista"
            onClick={onCreate}
          >
            <Icon name="plus" />
          </button>
        </div>
        <div className="flex flex-col gap-2 p-1">
          {lists.length === 0 && (
            <div className="px-3 py-2">
              <p className="text-xs text-slate-500">Nenhuma lista criada</p>
              <button
                type="button"
                onClick={onCreate}
                className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-sage-800 hover:bg-sage-50"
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
              aria-current={!isTemplate && list.id === selectedId ? 'true' : undefined}
              onClick={() => onSelect(list.id)}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${!isTemplate && list.id === selectedId ? 'bg-sage-50 font-semibold text-sage-900' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <span
                className={`size-2 shrink-0 rounded-full ${!isTemplate && list.id === selectedId ? 'bg-sage-700' : 'bg-slate-400'}`}
                aria-hidden="true"
              />
              <span className="min-w-0 break-words">{list.name}</span>
              <span className="ml-auto pl-2 text-xs">{list.items.length}</span>
            </button>
          ))}
        </div>
        <h2 className="mt-8 text-[11px] font-bold tracking-[0.14em] text-slate-500">CADASTROS</h2>
        <button
          type="button"
          onClick={onSelectCategories}
          aria-current={isCategories ? 'page' : undefined}
          className={`mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${isCategories ? 'bg-sage-100 text-sage-900' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <Icon name="edit" />
          Categorias
        </button>
        <button
          type="button"
          onClick={onSelectBrands}
          aria-current={isBrands ? 'page' : undefined}
          className={`mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${isBrands ? 'bg-sage-100 text-sage-900' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <Icon name="list" />
          Marcas
        </button>
      </nav>
      <div className="mt-auto pt-8">
        <div className="rounded-2xl bg-slate-50 p-4">
          <Icon name="leaf" className="mb-3 text-slate-600" />
          <p className="text-sm font-semibold leading-6 text-slate-800">
            Menos esquecimentos.
            <br />
            Mais tranquilidade.
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Uma boa compra começa com uma boa lista.
          </p>
          <div className="mt-4 h-1 w-8 rounded-full bg-sage-300" />
        </div>
        <p className="mt-4 text-xs text-slate-500">Uma lista para cada momento.</p>
      </div>
    </aside>
  )
}
