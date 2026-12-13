import { useId, useState } from 'react'

interface BrandFieldsProps {
  brands: string[]
  saved: boolean
  brand?: string
  alternativeBrand?: string
  twoColumns?: boolean
  /** Listas de compras gerais usam só uma marca. */
  withAlternative?: boolean
}

export function BrandFields({
  brands,
  saved,
  brand = '',
  alternativeBrand = '',
  twoColumns = false,
  withAlternative = true,
}: BrandFieldsProps) {
  const id = useId()
  const [preferred, setPreferred] = useState(brand)
  const [alternative, setAlternative] = useState(alternativeBrand)

  return (
    <div className={twoColumns ? 'grid gap-4 sm:grid-cols-2' : 'space-y-4'}>
      {(withAlternative ? ['brand', 'alternativeBrand'] as const : ['brand'] as const).map((field) => {
        const isPreferred = field === 'brand'
        const value = isPreferred ? preferred : alternative
        const other = isPreferred ? alternative : preferred

        return (
          <div key={field} className="space-y-2">
            <label htmlFor={`${id}-${field}`} className="block text-sm font-semibold">
              {!withAlternative ? 'Marca (opcional)' : isPreferred ? 'Marca preferida (opcional)' : 'Marca alternativa (opcional)'}
            </label>
            <select
              id={`${id}-${field}`}
              name={field}
              className="field"
              value={value}
              onChange={(event) =>
                (isPreferred ? setPreferred : setAlternative)(event.target.value)
              }
            >
              <option value="">{isPreferred ? 'Sem preferência' : 'Sem alternativa'}</option>
              {brands
                .filter((name) => name !== other || name === value)
                .map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              <option value="__new__">+ Criar nova marca</option>
            </select>
            {value === '__new__' && (
              <label className="block text-sm font-semibold">
                Nome da nova marca
                <input
                  name={`new-${field}`}
                  className="field mt-2"
                  autoComplete="off"
                  maxLength={80}
                  pattern=".*\S.*"
                  required
                  placeholder="Ex.: Nome da marca"
                />
              </label>
            )}
            {!isPreferred && (
              <p className="text-xs leading-5 text-slate-600">
                Use esta marca se a preferida não estiver disponível.
              </p>
            )}
          </div>
        )
      })}
      {!saved && (
        <p role="status" className="text-xs text-slate-600">
          Não foi possível salvar as marcas na sua conta. Tente novamente.
        </p>
      )}
    </div>
  )
}
