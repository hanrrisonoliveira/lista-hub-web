import { useId, useState } from 'react'
import { defaultCategory } from '../services/categoryNames'

interface CategoryFieldProps {
  categories: string[]
  defaultValue?: string
  saved: boolean
  placeholder?: string
}

export function CategoryField({
  categories,
  defaultValue = defaultCategory,
  saved,
  placeholder = 'Ex.: Produtos para o bebê',
}: CategoryFieldProps) {
  const id = useId()
  const [value, setValue] = useState(defaultValue)

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold">
        Categoria
      </label>
      <select
        id={id}
        name="category"
        className="field"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      >
        {categories.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
        <option value="">+ Criar nova categoria</option>
      </select>
      {value === '' && (
        <div>
          <label htmlFor={`${id}-new`} className="block text-sm font-semibold">
            Nome da nova categoria
          </label>
          <input
            id={`${id}-new`}
            name="newCategory"
            className="field mt-2"
            placeholder={placeholder}
            autoComplete="off"
            maxLength={80}
            pattern=".*\S.*"
            required
          />
          <p className="mt-2 text-xs text-slate-600">
            A categoria será criada ao salvar.
          </p>
        </div>
      )}
      {!saved && (
        <p role="status" className="text-xs text-slate-600">
          Não foi possível salvar as categorias na sua conta. Tente novamente.
        </p>
      )}
    </div>
  )
}
