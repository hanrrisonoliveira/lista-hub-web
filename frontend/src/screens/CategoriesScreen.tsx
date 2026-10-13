import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from '../components/Icon'
import { defaultCategory, normalizeCategory } from '../services/categoryStorage'

interface CategoriesScreenProps {
  categories: string[]
  saved: boolean
  onCreate: (name: string) => Promise<void>
  onRename: (current: string, name: string) => Promise<string | null>
  onRemove: (category: string) => Promise<void>
}

export function CategoriesScreen({
  categories,
  saved,
  onCreate,
  onRename,
  onRemove,
}: CategoriesScreenProps) {
  const [editing, setEditing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const name = normalizeCategory(String(new FormData(event.currentTarget).get('name') ?? ''))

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

      setMessage('Categoria atualizada. Os produtos vinculados também foram atualizados.')
      setEditing(null)
    } else {
      if (
        categories.some(
          (category) => category.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'),
        )
      ) {
        setError('Já existe uma categoria com esse nome.')

        return
      }

      try {
        await onCreate(name)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Não foi possível criar a categoria.')

        return
      }

      setMessage(`Categoria ${name} criada.`)
      form.reset()
    }

    setError('')
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-3 text-xs font-bold tracking-widest text-sage-700">SUA ORGANIZAÇÃO</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Categorias</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Crie e edite as categorias usadas nas listas de compras e no modelo mensal.
        </p>
      </div>
      <p className="text-xs text-slate-600">
        {saved
          ? 'Categorias salvas na sua conta.'
          : 'Não foi possível salvar as categorias. Tente novamente.'}
      </p>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          aria-labelledby="categories-title"
        >
          <h2 id="categories-title" className="text-lg font-bold">
            Suas categorias
          </h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {categories.map((category) => (
              <li key={category} className="flex flex-wrap items-center gap-3 py-4">
                <span className="min-w-0 flex-1 break-words font-semibold">{category}</span>
                {category === defaultCategory ? (
                  <span className="text-xs text-slate-600">Categoria fixa</span>
                ) : (
                  <>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Editar categoria ${category}`}
                      onClick={() => {
                        setEditing(category)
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
                      aria-label={`Excluir categoria ${category}`}
                      onClick={() => {
                        setRemoving(category)
                        setMessage('')
                      }}
                    >
                      <Icon name="trash" />
                    </button>
                  </>
                )}
                {removing === category && (
                  <div className="w-full rounded-xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-600">
                      Excluir {category}? Os produtos vinculados passarão para “Sem categoria”.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <button
                        type="button"
                        className="min-h-11 rounded-xl bg-red-700 px-4 text-sm font-semibold text-white"
                        onClick={async () => {
                          try {
                            await onRemove(category)
                          } catch (e) {
                            setError(e instanceof Error ? e.message : 'Não foi possível excluir.')

                            return
                          }

                          setRemoving(null)
                          if (editing === category) setEditing(null)
                          setError('')
                          setMessage(`Categoria ${category} excluída.`)
                        }}
                      >
                        Excluir categoria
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
          aria-labelledby="category-form-title"
        >
          <h2 id="category-form-title" className="mb-5 text-lg font-bold">
            {editing ? 'Editar categoria' : 'Criar categoria'}
          </h2>
          <form key={editing ?? 'new'} autoComplete="off" onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-semibold">
              Nome da categoria
              <input
                name="name"
                className="field mt-2"
                defaultValue={editing ?? ''}
                autoFocus={Boolean(editing)}
                placeholder="Ex.: Produtos para o bebê"
                maxLength={80}
                pattern=".*\S.*"
                required
                aria-describedby={error ? 'category-error' : undefined}
                aria-invalid={Boolean(error)}
              />
            </label>
            {error && (
              <p id="category-error" role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <button type="submit" className="primary-button w-full">
              <Icon name={editing ? 'check' : 'plus'} />
              {editing ? 'Salvar alterações' : 'Criar categoria'}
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
