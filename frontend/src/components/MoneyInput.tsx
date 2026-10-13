import { useId, useState } from 'react'

interface MoneyInputProps {
  name: string
  label: string
  defaultValue?: number
  autoFocus?: boolean
}

const formatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function MoneyInput({ name, label, defaultValue = 0, autoFocus = false }: MoneyInputProps) {
  const id = useId()
  const [digits, setDigits] = useState(String(Math.round(defaultValue * 100)))
  const amount = Number(digits) / 100

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoFocus={autoFocus}
        autoComplete="off"
        className="field mt-2"
        placeholder="0,00"
        value={digits ? formatter.format(amount) : ''}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const nextDigits = event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '')

          if (nextDigits.length <= 8) setDigits(nextDigits)
        }}
      />
      <input type="hidden" name={name} value={amount.toFixed(2)} />
      <p id={`${id}-hint`} className="mt-2 text-xs leading-5 text-slate-600">
        Digite apenas números.
      </p>
    </div>
  )
}
