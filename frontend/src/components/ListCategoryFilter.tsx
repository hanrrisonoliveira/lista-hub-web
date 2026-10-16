import { useId } from 'react'
import { filterListsByCategory, getListCategories } from '../services/listCategories'
import type { ShoppingList } from '../types/shopping'

interface ListCategoryFilterProps {
  lists: ShoppingList[]
  value: string
  onChange: (value: string) => void
}

export function ListCategoryFilter({ lists, value, onChange }: ListCategoryFilterProps) {
  const id = useId()
  const categories = getListCategories(lists)
  const count = filterListsByCategory(lists, value).length

  if (value && !categories.includes(value)) categories.push(value)

  return (
    <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="w-full min-w-0 sm:max-w-xs">
        <label htmlFor={id} className="block text-sm font-semibold">Filtrar por categoria da lista</label>
        <select id={id} className="field mt-2" value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">Todas as categorias</option>
          {categories.map((category) => (
            <option key={category} value={category}>{category} ({filterListsByCategory(lists, category).length})</option>
          ))}
        </select>
      </div>
      <p role="status" className="min-w-0 flex-1 break-words py-3 text-sm text-slate-600">
        {count} {count === 1 ? 'lista encontrada' : 'listas encontradas'}{value ? ` em ${value}` : ' em todas as categorias'}
      </p>
      {value && <button type="button" className="secondary-button" onClick={() => onChange('')}>Limpar filtro</button>}
    </div>
  )
}
