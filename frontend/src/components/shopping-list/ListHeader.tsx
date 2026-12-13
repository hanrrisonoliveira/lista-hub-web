import { Icon } from '../Icon'
import { listCategoryName } from '../../services/listCategories'
import { listTypeInfo } from '../../services/listTypes'
import { listStatus, listStatusLabel } from '../../services/listLifecycle'
import type { ShoppingList } from '../../types/shopping'

interface ListHeaderProps {
  list: ShoppingList
  readOnly: boolean
  onRename: () => void
  onDelete: () => void
  onBack: () => void
}

export function ListHeader({ list, readOnly, onRename, onDelete, onBack }: ListHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="page-title">{list.name}</h1>
        <p className="mt-1 text-sm text-muted [overflow-wrap:anywhere]">
          {listTypeInfo(list.type).label} · {listCategoryName(list)} · {listStatusLabel[listStatus(list)]}
        </p>
      </div>
      <div className="flex items-center gap-1">
        {!readOnly && (
          <button type="button" className="icon-button" aria-label="Editar nome e categoria da lista" onClick={onRename}>
            <Icon name="edit" />
          </button>
        )}
        <button
          type="button"
          className="icon-button hover:bg-red-50 hover:text-red-800"
          aria-label="Excluir lista"
          onClick={onDelete}
        >
          <Icon name="trash" />
        </button>
        <button type="button" className="secondary-button ml-2 hidden sm:inline-flex" onClick={onBack}>
          <Icon name="arrow" className="rotate-180" />
          Visão geral
        </button>
      </div>
    </div>
  )
}
