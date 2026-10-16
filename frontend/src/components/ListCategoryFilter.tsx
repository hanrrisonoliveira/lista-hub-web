import { filterListsByCategory, getListCategories } from '../services/listCategories'
import type { ShoppingList } from '../types/shopping'
import { CategoryFilterSelect } from './CategoryFilterSelect'

interface ListCategoryFilterProps {
  lists: ShoppingList[]
  value: string
  onChange: (value: string) => void
}

export function ListCategoryFilter({ lists, value, onChange }: ListCategoryFilterProps) {
  const categories = getListCategories(lists)
  const count = filterListsByCategory(lists, value).length

  if (value && !categories.includes(value)) categories.push(value)

  return (
    <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <CategoryFilterSelect
        value={value}
        onChange={onChange}
        options={[
          { value: '', label: 'Todas as categorias', count: lists.length },
          ...categories.map((category) => ({ value: category, label: category, count: filterListsByCategory(lists, category).length })),
        ]}
      />
      <p role="status" className="min-w-0 flex-1 break-words py-3 text-sm text-slate-600">
        {count} {count === 1 ? 'lista encontrada' : 'listas encontradas'}{value ? ` em ${value}` : ' em todas as categorias'}
      </p>
      {value && <button type="button" className="secondary-button" onClick={() => onChange('')}>Limpar filtro</button>}
    </div>
  )
}
