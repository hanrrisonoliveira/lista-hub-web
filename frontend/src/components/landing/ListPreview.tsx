import { Icon } from '../Icon'

const items = [
  { name: 'Arroz 5 kg', price: 'R$ 27,90', done: true },
  { name: 'Feijão carioca', price: 'R$ 17,58', done: true },
  { name: 'Café 500 g', price: 'R$ 37,00', done: false },
  { name: 'Leite integral', price: 'R$ 31,74', done: false },
]

// Static example of the list screen; it illustrates the product and is not interactive.
export function ListPreview() {
  return (
    <div
      role="img"
      aria-label="Exemplo de lista de compras: 2 de 4 produtos no carrinho, somando R$ 45,48."
      className="w-full max-w-sm rounded-3xl border border-line bg-surface p-4 shadow-[0_20px_50px_-20px_#15223833]"
    >
      <div aria-hidden="true">
        <div className="rounded-2xl bg-navigation p-4 text-white">
          <div className="flex justify-between text-xs text-slate-300">
            <span className="font-semibold text-slate-200">No carrinho</span>
            <span>2 de 4 produtos</span>
          </div>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">R$ 45,48</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-1/2 rounded-full bg-accent" />
          </div>
        </div>
        <p className="mt-4 flex justify-between px-1 text-sm font-semibold text-muted">
          <span>Mercearia</span>
          <span className="tabular-nums">2/4</span>
        </p>
        <ul className="mt-1 divide-y divide-line">
          {items.map((item) => (
            <li key={item.name} className="flex items-center gap-3 px-1 py-3">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${item.done ? 'border-primary bg-primary text-on-primary' : 'border-slate-500'}`}
              >
                {item.done && <Icon name="check" className="size-3.5" />}
              </span>
              <span className={`min-w-0 flex-1 font-semibold ${item.done ? 'text-muted line-through' : ''}`}>{item.name}</span>
              <span className={`font-semibold tabular-nums ${item.done ? 'text-muted' : ''}`}>{item.price}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
