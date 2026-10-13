import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from '../components/Icon'
import { normalizeBrand } from '../services/brandStorage'

interface BrandsScreenProps {
  brands: string[]
  saved: boolean
  onCreate: (name: string) => Promise<void>
  onRename: (current: string, name: string) => Promise<string | null>
  onRemove: (name: string) => Promise<void>
}

export function BrandsScreen({ brands, saved, onCreate, onRename, onRemove }: BrandsScreenProps) {
  const [editing, setEditing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const name = normalizeBrand(String(new FormData(event.currentTarget).get('name') ?? ''))

    if (!name || name.length > 80) {
      setError('Informe um nome de até 80 caracteres.')

      return
    }

    if (editing) {
      const failure = await onRename(editing, name)

      if (failure) {
        setError(failure)

        return
      }

      setEditing(null)
      setMessage('Marca atualizada nos produtos vinculados.')
    } else {
      if (
        brands.some((brand) => brand.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))
      ) {
        setError('Já existe uma marca com esse nome.')

        return
      }

      try {
        await onCreate(name)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Não foi possível criar a marca.')

        return
      }

      form.reset()
      setMessage(`Marca ${name} criada.`)
    }

    setError('')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Marcas</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Gerencie as marcas preferidas e alternativas dos produtos. Escolher uma marca continua
          opcional.
        </p>
      </div>
      <p className="text-xs text-slate-600">
        {saved
          ? 'Marcas salvas na sua conta.'
          : 'Não foi possível salvar as marcas. Tente novamente.'}
      </p>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          aria-labelledby="brands-title"
        >
          <h2 id="brands-title" className="text-lg font-bold">
            Suas marcas
          </h2>
          {!brands.length && (
            <p className="py-8 text-sm text-slate-600">
              Nenhuma marca cadastrada. Crie sua primeira marca no formulário.
            </p>
          )}
          <ul className="mt-4 divide-y divide-slate-100">
            {brands.map((brand) => (
              <li key={brand} className="flex flex-wrap items-center gap-3 py-4">
                <span className="min-w-0 flex-1 break-words font-semibold">{brand}</span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Editar marca ${brand}`}
                  onClick={() => {
                    setEditing(brand)
                    setRemoving(null)
                    setError('')
                    setMessage('')
                  }}
                >
                  <Icon name="edit" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Excluir marca ${brand}`}
                  onClick={() => setRemoving(brand)}
                >
                  <Icon name="trash" />
                </button>
                {removing === brand && (
                  <div className="w-full rounded-xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-600">
                      Excluir {brand}? A marca será removida dos campos de preferência e
                      alternativa. Os produtos serão preservados.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <button
                        type="button"
                        className="min-h-11 rounded-xl bg-red-700 px-4 text-sm font-semibold text-white"
                        onClick={async () => {
                          try {
                            await onRemove(brand)
                          } catch (e) {
                            setError(e instanceof Error ? e.message : 'Não foi possível excluir.')

                            return
                          }

                          setRemoving(null)
                          if (editing === brand) setEditing(null)
                          setError('')
                          setMessage(`Marca ${brand} excluída.`)
                        }}
                      >
                        Excluir marca
                      </button>
                      <button
                        type="button"
                        className="min-h-11 px-4 text-sm font-semibold text-slate-600"
                        onClick={() => setRemoving(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section
          className="sticky top-4 z-10 order-first max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:order-none"
          aria-labelledby="brand-form-title"
        >
          <h2 id="brand-form-title" className="mb-5 text-lg font-bold">
            {editing ? 'Editar marca' : 'Criar marca'}
          </h2>
          <form key={editing ?? 'new'} onSubmit={submit} autoComplete="off" className="space-y-4">
            <label className="block text-sm font-semibold">
              Nome da marca
              <input
                name="name"
                className="field mt-2"
                defaultValue={editing ?? ''}
                autoFocus={Boolean(editing)}
                maxLength={80}
                pattern=".*\S.*"
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'brand-error' : undefined}
              />
            </label>
            {error && (
              <p id="brand-error" role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <button type="submit" className="primary-button w-full">
              <Icon name={editing ? 'check' : 'plus'} />
              {editing ? 'Salvar alterações' : 'Criar marca'}
            </button>
            {editing && (
              <button
                type="button"
                className="min-h-11 w-full text-sm font-semibold text-slate-600"
                onClick={() => {
                  setEditing(null)
                  setError('')
                }}
              >
                Cancelar edição
              </button>
            )}
          </form>
        </section>
      </div>
      <p role="status" aria-live="polite" className="text-sm text-sage-800">
        {message}
      </p>
    </div>
  )
}
