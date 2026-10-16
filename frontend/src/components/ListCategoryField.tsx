import { useId } from 'react'

interface ListCategoryFieldProps {
  categories: string[]
  defaultValue?: string
  disabled?: boolean
}

export function ListCategoryField({ categories, defaultValue, disabled }: ListCategoryFieldProps) {
  const id = useId()

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">Categoria da lista <span className="font-normal text-slate-600">(opcional)</span></label>
      <input
        id={id}
        name="listCategory"
        className="field mt-2"
        list={`${id}-suggestions`}
        defaultValue={defaultValue}
        disabled={disabled}
        maxLength={80}
        autoComplete="off"
        placeholder="Ex.: Mercado, Escola ou Casa"
        aria-describedby={`${id}-hint`}
      />
      <datalist id={`${id}-suggestions`}>
        {categories.map((category) => <option key={category} value={category} />)}
      </datalist>
      <p id={`${id}-hint`} className="mt-2 text-xs leading-5 text-slate-600">
        Digite uma categoria ou reutilize uma sugestão para filtrar suas listas depois. Se deixar em branco, a lista ficará sem categoria.
      </p>
    </div>
  )
}
