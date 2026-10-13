import { useId, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from './Icon'

export interface CatalogActions {
  saved: boolean
  onCreate: (name: string) => Promise<void>
  onRename: (current: string, name: string) => Promise<string | null>
  onRemove: (name: string) => Promise<void>
}

interface CatalogScreenProps extends CatalogActions {
  entries: string[]
  title: string
  singular: 'marca' | 'categoria'
  description: string
  placeholder: string
  normalize: (name: string) => string
  fixedEntry?: string
  removalDescription: string
  renamedMessage: string
}

export function CatalogScreen({
  entries,
  saved,
  onCreate,
  onRename,
  onRemove,
  title, singular, description, placeholder, normalize, fixedEntry,
  removalDescription, renamedMessage,
}: CatalogScreenProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const locked = useRef(false)
  const [pending, setPending] = useState<'save' | 'remove' | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current) return
    const form = event.currentTarget
    const name = normalize(String(new FormData(form).get('name') ?? ''))

    setRemoving(null)
    setError('')
    setMessage('')

    if (!name || name.length > 80) {
      setError('Informe um nome de até 80 caracteres.')

      return
    }

    if (entries.some((entry) => entry !== editing &&
      entry.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) {
      setError(`Já existe uma ${singular} com esse nome.`)

      return
    }

    locked.current = true
    setPending('save')

    try {
      if (editing) {
        const failure = await onRename(editing, name)

        if (failure) throw new Error(failure)
        setEditing(null)
        setMessage(renamedMessage)
      } else {
        await onCreate(name)
        form.reset()
        setMessage(`${singular === 'marca' ? 'Marca' : 'Categoria'} ${name} criada.`)
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível salvar. Tente novamente.')
      requestAnimationFrame(() => inputRef.current?.focus())
    } finally {
      locked.current = false
      setPending(null)
    }
  }

  async function remove(name: string) {
    if (locked.current) return
    locked.current = true
    setPending('remove')
    setError('')
    setMessage('')

    try {
      await onRemove(name)
      setRemoving(null)
      if (editing === name) setEditing(null)
      setMessage(`${singular === 'marca' ? 'Marca' : 'Categoria'} ${name} excluída.`)
      requestAnimationFrame(() => inputRef.current?.focus())
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível excluir. Tente novamente.')
    } finally {
      locked.current = false
      setPending(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="surface-panel p-5 sm:p-7">
        <p className="mb-3 text-xs font-bold tracking-widest text-brand-700">SUA ORGANIZAÇÃO</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          {description}
        </p>
      </div>
      <p className="text-xs text-slate-600">
        {saved
          ? `${title} salvas na sua conta.`
          : 'Não foi possível salvar. Tente novamente.'}
      </p>
      <fieldset disabled={Boolean(pending)} className="min-w-0 border-0 p-0">
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section
            className="surface-panel p-5 sm:p-6"
            aria-labelledby={`${id}-entries`}
          >
            <h2 id={`${id}-entries`} className="text-lg font-bold">
              Suas {title.toLocaleLowerCase('pt-BR')}
            </h2>
            {!entries.length && (
              <p className="py-8 text-sm leading-6 text-slate-600">
                Nenhuma {singular} cadastrada. Crie a primeira no formulário.
              </p>
            )}
            <ul className="mt-4 divide-y divide-slate-100">
              {entries.map((entry) => (
                <li key={entry} className="flex flex-wrap items-center gap-3 py-4">
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere] font-semibold">{entry}</span>
                  {entry === fixedEntry ? (
                    <span className="text-xs text-slate-600">Categoria fixa</span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Editar ${singular} ${entry}`}
                        onClick={() => {
                          setEditing(entry)
                          setRemoving(null)
                          setError('')
                          setMessage('')
                          requestAnimationFrame(() => inputRef.current?.focus())
                        }}
                      >
                        <Icon name="edit" />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Excluir ${singular} ${entry}`}
                        aria-expanded={removing === entry}
                        aria-controls={removing === entry ? `${id}-confirmation` : undefined}
                        onClick={() => {
                          setRemoving(entry)
                          setError('')
                          setMessage('')
                        }}
                      >
                        <Icon name="trash" />
                      </button>
                    </>
                  )}
                  {removing === entry && (
                    <div id={`${id}-confirmation`} className="w-full rounded-xl bg-slate-50 p-4">
                      <p className="text-sm text-slate-600">
                        Excluir {entry}? {removalDescription}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3">
                        <button
                          type="button"
                          className="danger-button"
                          onClick={() => void remove(entry)}
                        >
                          {pending === 'remove' ? 'Excluindo…' : `Excluir ${singular}`}
                        </button>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => setRemoving(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section
            className="surface-panel order-first p-5 xl:sticky xl:top-4 xl:order-none"
            aria-labelledby={`${id}-form-title`}
          >
            <h2 id={`${id}-form-title`} className="mb-5 text-lg font-bold">
              {editing ? `Editar ${singular}` : `Criar ${singular}`}
            </h2>
            <form key={editing ?? 'new'} autoComplete="off" onSubmit={submit} aria-busy={pending === 'save'} className="space-y-4">
              <label className="block text-sm font-semibold">
                Nome da {singular}
                <input
                  ref={inputRef}
                  name="name"
                  className="field mt-2"
                  defaultValue={editing ?? ''}
                  placeholder={placeholder}
                  maxLength={80}
                  pattern=".*\S.*"
                  required
                  aria-describedby={error && !removing ? `${id}-error` : undefined}
                  aria-invalid={Boolean(error) && !removing}
                />
              </label>
              {error && !removing && (
                <p id={`${id}-error`} role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
              <button type="submit" className="primary-button w-full">
                <Icon name={editing ? 'check' : 'plus'} />
                {pending === 'save' ? 'Salvando…' : editing ? 'Salvar alterações' : `Criar ${singular}`}
              </button>
              {editing && (
                <button
                  type="button"
                  className="secondary-button w-full"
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
      </fieldset>
      <p role="status" aria-atomic="true" className="text-sm text-brand-800">
        {message}
      </p>
    </div>
  )
}
