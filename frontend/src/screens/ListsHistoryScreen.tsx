import { useState } from 'react'
import { Icon } from '../components/Icon'
import { ShoppingListCards } from '../components/ShoppingListCards'
import { ListCategoryFilter } from '../components/ListCategoryFilter'
import { filterListsByCategory } from '../services/listCategories'
import { listStatus, type ListAction } from '../services/listLifecycle'
import type { ShoppingList } from '../types/shopping'

interface ListsHistoryScreenProps {
  status: 'completed' | 'archived'
  lists: ShoppingList[]
  loading: boolean
  busy: boolean
  onOpenList: (id: string) => void
  onDeleteList: (id: string) => void
  onListAction: (id: string, action: ListAction) => Promise<void>
  onBack: () => void
}

export function ListsHistoryScreen({ status, lists, loading, busy, onOpenList, onDeleteList, onListAction, onBack }: ListsHistoryScreenProps) {
  const [category, setCategory] = useState('')
  const archived = status === 'archived'
  const historyLists = lists.filter((list) => listStatus(list) === status)
  const visibleLists = filterListsByCategory(historyLists, category)
  const title = archived ? 'Listas arquivadas' : 'Listas finalizadas'

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="page-heading">
        <div className="min-w-0">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-widest text-brand-700">
            <Icon name={archived ? 'archive' : 'check'} className="size-4" />
            HISTÓRICO DE COMPRAS
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            {archived
              ? 'Consulte suas compras guardadas. Restaure uma lista para que ela volte às finalizadas.'
              : 'Consulte suas compras finalizadas, incluindo as pendências preservadas. Abra uma lista para reabri-la ou arquive para guardar o histórico.'}
          </p>
        </div>
        <button type="button" className="secondary-button" onClick={onBack}>
          <Icon name="arrow" className="rotate-180" /> Voltar à visão geral
        </button>
      </div>
      <section aria-label={title} aria-busy={loading}>
        {loading ? (
          <>
            <p role="status" className="sr-only">Carregando {title.toLocaleLowerCase('pt-BR')}…</p>
            <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 motion-safe:animate-pulse">
              {[0, 1, 2].map((card) => (
                <div key={card} className="surface-panel space-y-5 p-5">
                  <div className="size-10 rounded-xl bg-slate-100" />
                  <div className="h-6 w-2/3 rounded bg-slate-200" />
                  <div className="h-4 w-1/2 rounded bg-slate-100" />
                  <div className="h-2 rounded-full bg-slate-100" />
                  <div className="h-11 rounded-xl bg-slate-100" />
                </div>
              ))}
            </div>
          </>
        ) : <>
          <ListCategoryFilter lists={historyLists} value={category} onChange={setCategory} />
          <p className="my-5 text-sm text-slate-600">
            {visibleLists.length} {visibleLists.length === 1 ? 'lista' : 'listas'} {archived ? 'no arquivo' : visibleLists.length === 1 ? 'finalizada' : 'finalizadas'}
          </p>
          {visibleLists.length ? <ShoppingListCards
            lists={visibleLists}
            busy={busy}
            onOpenList={onOpenList}
            onDeleteList={onDeleteList}
            onListAction={onListAction}
          /> : <div className="surface-panel px-5 py-12 text-center">
            <Icon name={archived ? 'archive' : 'check'} className="mx-auto mb-4 size-10 text-brand-700" />
            <h2 className="text-lg font-bold">{category ? 'Nenhuma lista nesta categoria' : archived ? 'Nenhuma lista arquivada' : 'Nenhuma lista finalizada'}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
              {category ? 'Limpe o filtro para consultar as outras categorias do histórico.' : archived ? 'Arquive uma lista finalizada para encontrá-la aqui, com os produtos e as quantidades preservados.' : 'Ao finalizar uma compra, mesmo com produtos pendentes, a lista aparecerá aqui.'}
            </p>
            <button type="button" className="secondary-button mt-6" onClick={() => category ? setCategory('') : onBack()}>{category ? 'Limpar filtro' : 'Ver listas em andamento'}</button>
          </div>}
        </>}
      </section>
    </div>
  )
}
