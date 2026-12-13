import { useState } from 'react'
import { Icon } from '../Icon'

interface CategoryOrderPanelProps {
  market: boolean
  categories: string[]
  saved: boolean
  onSave: (names: string[]) => Promise<void>
}

/** Define a ordem das categorias nas listas; no mercado, a dos corredores. */
export function CategoryOrderPanel({ market, categories, saved, onSave }: CategoryOrderPanelProps) {
  const [draft, setDraft] = useState<string[] | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  // Se uma categoria for criada ou removida nesse meio-tempo, a ordem não salva é descartada.
  const current = draft !== null && draft.length === categories.length && draft.every((name) => categories.includes(name))
  const order = current ? draft : categories
  const changed = current && draft.join('\n') !== categories.join('\n')

  function move(index: number, offset: -1 | 1) {
    const next = [...order]
    const target = index + offset

    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setDraft(next)
    setMessage(`${next[target]} agora está na posição ${target + 1}.`)
    setError('')
  }

  async function save() {
    setPending(true)
    setError('')

    try {
      await onSave(order)
      setDraft(null)
      setMessage('Ordem salva. As listas passam a seguir esta sequência.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar a ordem.')
    } finally {
      setPending(false)
    }
  }

  if (categories.length < 2) return null

  return (
    <section aria-labelledby="category-order-title" className="surface-panel mt-6 p-5 sm:p-6">
      <h2 id="category-order-title" className="text-lg font-bold">{market ? 'Ordem no mercado' : 'Ordem nas listas'}</h2>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
        {market ? 'Coloque as categorias na ordem em que você passa pelos corredores.' : 'Coloque as categorias na ordem em que prefere ver os itens.'}
        {' '}As listas e os modelos deste tipo seguem essa sequência.
      </p>
      <ol className="mt-4 divide-y divide-line">
        {order.map((category, index) => (
          <li key={category} className="flex items-center gap-3 py-1">
            <span className="w-6 shrink-0 text-right text-sm tabular-nums text-muted">{index + 1}</span>
            <span className="min-w-0 flex-1 break-words font-semibold">{category}</span>
            <button
              type="button"
              className="icon-button"
              aria-label={`Subir ${category}`}
              disabled={pending || index === 0}
              onClick={() => move(index, -1)}
            >
              <Icon name="chevron-right" className="-rotate-90" />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={`Descer ${category}`}
              disabled={pending || index === order.length - 1}
              onClick={() => move(index, 1)}
            >
              <Icon name="chevron-right" className="rotate-90" />
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="primary-button" disabled={!saved || !changed || pending} onClick={() => { void save() }}>
          <Icon name="check" /> {pending ? 'Salvando…' : 'Salvar ordem'}
        </button>
        {changed && (
          <button type="button" className="secondary-button" disabled={pending} onClick={() => { setDraft(null); setMessage('Alterações descartadas.') }}>
            Desfazer
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <p role="status" className="sr-only">{message}</p>
    </section>
  )
}
