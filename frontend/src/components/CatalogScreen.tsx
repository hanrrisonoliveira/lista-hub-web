import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from './Icon'
import { MobileAddButton } from './MobileAddButton'
import { SuccessToast } from './SuccessToast'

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
  const mobileInputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [formOpen, setFormOpen] = useState(false)
  const locked = useRef(false)
  const [pending, setPending] = useState<'save' | 'remove' | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const dismissMessage = useCallback(() => setMessage(''), [])
  const [error, setError] = useState('')

  useEffect(() => {
    if (formOpen) dialogRef.current?.showModal()
    else dialogRef.current?.close()
  }, [formOpen])

  useEffect(() => {
    if (!formOpen) return
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => { document.body.style.overflow = previousOverflow }
  }, [formOpen])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 40rem)')
    const closeOnDesktop = () => { if (desktop.matches) setFormOpen(false) }

    desktop.addEventListener('change', closeOnDesktop)

    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  function openForm(entry: string | null) {
    setEditing(entry)
    setRemoving(null)
    setError('')
    setMessage('')
    if (window.matchMedia('(width < 40rem)').matches) setFormOpen(true)
    else requestAnimationFrame(() => inputRef.current?.focus())
  }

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

      setFormOpen(false)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível salvar. Tente novamente.')
      requestAnimationFrame(() => (dialogRef.current?.open ? mobileInputRef.current : inputRef.current)?.focus())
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
      if (window.matchMedia('(min-width: 40rem)').matches) requestAnimationFrame(() => inputRef.current?.focus())
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível excluir. Tente novamente.')
    } finally {
      locked.current = false
      setPending(null)
    }
  }

  function renderForm(mobile: boolean) {
    return (
      <form key={editing ?? 'new'} autoComplete="off" onSubmit={submit} aria-busy={pending === 'save'} className="space-y-4">
        <label className="block text-sm font-semibold">
          Nome da {singular}
          <input
            ref={mobile ? mobileInputRef : inputRef}
            name="name"
            className="field mt-2"
            defaultValue={editing ?? ''}
            placeholder={placeholder}
            maxLength={80}
            pattern=".*\S.*"
            required
            aria-describedby={error && !removing ? `${id}-${mobile ? 'mobile-' : ''}error` : undefined}
            aria-invalid={Boolean(error) && !removing}
          />
        </label>
        {error && !removing && (
          <p id={`${id}-${mobile ? 'mobile-' : ''}error`} role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" className="primary-button w-full">
          <Icon name={editing ? 'check' : 'plus'} />
          {pending === 'save' ? 'Salvando…' : editing ? 'Salvar alterações' : `Criar ${singular}`}
        </button>
        {(editing || mobile) && (
          <button
            type="button"
            className="secondary-button w-full"
            onClick={() => {
              if (mobile) setFormOpen(false)
              else {
                setEditing(null)
                setError('')
              }
            }}
          >
            {mobile ? 'Cancelar' : 'Cancelar edição'}
          </button>
        )}
      </form>
    )
  }

  return (
    <div className="mobile-action-screen space-y-6">
      <MobileAddButton
        label={`Criar ${singular}`}
        disabled={Boolean(pending)}
        onClick={() => openForm(null)}
      />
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
                Nenhuma {singular} cadastrada.
                <span className="sm:hidden"> Toque no + para criar a primeira.</span>
                <span className="hidden sm:inline"> Crie a primeira no formulário.</span>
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
                        onClick={() => openForm(entry)}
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
            className="surface-panel order-first hidden p-5 sm:block xl:sticky xl:top-4 xl:order-none"
            aria-labelledby={`${id}-form-title`}
          >
            <h2 id={`${id}-form-title`} className="mb-5 text-lg font-bold">
              {editing ? `Editar ${singular}` : `Criar ${singular}`}
            </h2>
            {renderForm(false)}
          </section>
        </div>
      </fieldset>
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-mobile-form-title`}
        onCancel={(event) => {
          if (locked.current) event.preventDefault()
          else setFormOpen(false)
        }}
        onClose={() => setFormOpen(false)}
        className="animated-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
      >
        <h2 id={`${id}-mobile-form-title`} className="mb-5 text-lg font-bold">
          {editing ? `Editar ${singular}` : `Criar ${singular}`}
        </h2>
        <fieldset disabled={Boolean(pending)} className="min-w-0 border-0 p-0">
          {formOpen && renderForm(true)}
        </fieldset>
      </dialog>
      <SuccessToast message={message} onDismiss={dismissMessage} />
    </div>
  )
}
