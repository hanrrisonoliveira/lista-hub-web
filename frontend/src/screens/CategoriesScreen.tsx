import { useState } from 'react'
import { CatalogManager } from '../components/CatalogManager'
import { CategoryOrderPanel } from '../components/categories/CategoryOrderPanel'
import { defaultCategory, normalizeCategory } from '../services/categoryNames'
import { listTypeInfo, listTypes } from '../services/listTypes'
import type { ListType } from '../types/shopping'

interface CategoriesScreenProps {
  categories: Record<ListType, string[]>
  saved: boolean
  onCreate: (type: ListType, name: string) => Promise<void>
  onRename: (type: ListType, current: string, name: string) => Promise<string | null>
  onRemove: (type: ListType, name: string) => Promise<void>
  onSaveOrder: (type: ListType, names: string[]) => Promise<void>
}

export function CategoriesScreen({ categories, saved, onCreate, onRename, onRemove, onSaveOrder }: CategoriesScreenProps) {
  const [type, setType] = useState<ListType>('MARKET')
  const info = listTypeInfo(type)

  return (
    <>
      <div role="group" aria-label="Tipo de lista das categorias" className="mb-6 flex flex-wrap gap-2">
        {listTypes.map((entry) => (
          <button key={entry.type} type="button" className="filter-chip" aria-pressed={entry.type === type} onClick={() => setType(entry.type)}>
            {entry.label}
            <span className="tabular-nums opacity-80">{categories[entry.type].length}</span>
          </button>
        ))}
      </div>
      <CatalogManager
        key={type}
        entries={categories[type]}
        saved={saved}
        onCreate={(name) => onCreate(type, name)}
        onRename={(current, name) => onRename(type, current, name)}
        onRemove={(name) => onRemove(type, name)}
        title="Categorias de itens"
        singular="categoria"
        description={`Crie e edite as categorias que agrupam os itens das listas e dos modelos do tipo ${info.label}.`}
        placeholder={info.categoryExample}
        normalize={normalizeCategory}
        fixedEntry={defaultCategory}
        removalDescription="Os itens vinculados passarão para “Sem categoria”."
        renamedMessage="Categoria atualizada. Os itens vinculados também foram atualizados."
      />
      <CategoryOrderPanel key={`${type}-order`} market={type === 'MARKET'} categories={categories[type]} saved={saved} onSave={(names) => onSaveOrder(type, names)} />
    </>
  )
}
