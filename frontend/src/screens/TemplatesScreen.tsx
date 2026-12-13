import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from '../components/Icon'
import { ListTypeField } from '../components/ListTypeField'
import { itemCountLabel, listTypeInfo } from '../services/listTypes'
import { starterTemplates } from '../services/starterTemplates'
import type { ListTemplate, ListType, NewTemplate } from '../types/shopping'

interface TemplatesScreenProps {
  templates: ListTemplate[]
  onOpen: (id: string) => void
  onCreate: (template: NewTemplate) => Promise<void>
}

export function TemplatesScreen({ templates, onOpen, onCreate }: TemplatesScreenProps) {
  const [error, setError] = useState('')

  async function create(template: NewTemplate) {
    setError('')

    try {
      await onCreate(template)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível criar o modelo.')
    }
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)

    void create({ name: String(data.get('name')).trim(), type: String(data.get('type')) as ListType, items: [] })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Modelos</h1>
        <p className="page-description">Guarde listas que se repetem e comece a próxima sem anotar tudo de novo.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="templates-title" className="surface-panel p-5 sm:p-6">
            <h2 id="templates-title" className="text-lg font-bold">Seus modelos</h2>
            {templates.length ? (
              <ul className="mt-4 divide-y divide-line">
                {templates.map((template) => {
                  const info = listTypeInfo(template.type)

                  return (
                    <li key={template.id}>
                      <button
                        type="button"
                        className="flex min-h-16 w-full items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-primary-soft"
                        onClick={() => onOpen(template.id)}
                      >
                        <span className="rounded-xl bg-primary-soft p-2 text-primary"><Icon name={info.icon} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold [overflow-wrap:anywhere]">{template.name}</span>
                          <span className="block text-xs text-muted">{info.label} · {itemCountLabel(info, template.items.length)}</span>
                        </span>
                        <Icon name="chevron-right" className="text-muted" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm leading-6 text-muted">Você ainda não tem modelos. Crie o seu ou comece por um pronto.</p>
            )}
          </section>
          <section aria-labelledby="starters-title" className="surface-panel p-5 sm:p-6">
            <h2 id="starters-title" className="text-lg font-bold">Modelos prontos</h2>
            <p className="mt-1 text-sm leading-6 text-muted">Ao usar, o modelo é copiado para a sua conta e você ajusta como quiser.</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {starterTemplates.map(({ description, ...template }) => (
                <li key={template.name} className="flex flex-col rounded-2xl border border-line p-4">
                  <h3 className="font-bold">{template.name}</h3>
                  <p className="mt-1 flex-1 text-sm leading-6 text-muted">{description}</p>
                  <p className="mt-2 text-xs text-muted">{itemCountLabel(listTypeInfo(template.type), template.items.length)}</p>
                  <button type="button" className="secondary-button mt-3 w-full" aria-label={`Usar modelo ${template.name}`} onClick={() => { void create(template) }}>
                    <Icon name="plus" /> Usar modelo
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section aria-labelledby="new-template-title" className="surface-panel p-5">
          <h2 id="new-template-title" className="mb-5 text-lg font-bold">Criar modelo</h2>
          <form onSubmit={submit} autoComplete="off" className="space-y-4">
            <label className="block text-sm font-semibold">
              Nome do modelo
              <input className="field mt-2" name="name" placeholder="Ex.: Compra do mês" maxLength={80} pattern=".*\S.*" required />
            </label>
            <ListTypeField legend="Tipo das listas criadas" />
            <button type="submit" className="primary-button w-full"><Icon name="plus" /> Criar modelo</button>
          </form>
        </section>
      </div>
    </div>
  )
}
