import { Icon } from './Icon'
import { listTypes } from '../services/listTypes'

interface ListTypeFieldProps {
  legend: string
}

/** O tipo define os campos da lista e não muda depois da criação. */
export function ListTypeField({ legend }: ListTypeFieldProps) {
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="mt-2 grid gap-2">
        {listTypes.map((info, index) => (
          <label
            key={info.type}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-line p-3 hover:border-primary has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input type="radio" name="type" value={info.type} defaultChecked={index === 0} className="size-4 shrink-0 accent-primary" />
            <Icon name={info.icon} className="text-primary" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{info.label}</span>
              <span className="block text-xs leading-5 text-muted">{info.description}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
