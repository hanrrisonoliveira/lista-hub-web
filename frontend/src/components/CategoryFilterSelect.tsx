import { useCallback, useId, useRef, useState } from 'react'
import { useAnchoredPopover } from '../hooks/useAnchoredPopover'
import { useActiveOptionScroll } from '../hooks/useActiveOptionScroll'
import { Icon } from './Icon'

interface CategoryFilterOption {
  value: string
  label: string
  count: number
}

interface CategoryFilterSelectProps {
  options: CategoryFilterOption[]
  value: string
  onChange: (value: string) => void
}

export function CategoryFilterSelect({ options, value, onChange }: CategoryFilterSelectProps) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const listbox = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value))
  const selected = options[selectedIndex]
  const close = useCallback(() => setOpen(false), [])

  useAnchoredPopover(open, trigger, panel, root, close)

  useActiveOptionScroll(open, activeIndex, listbox)

  function select(index: number) {
    const option = options[index]

    if (!option) return
    onChange(option.value)
    close()
    trigger.current?.focus()
  }

  return (
    <div ref={root} className="w-full min-w-0 sm:max-w-xs" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) close()
    }}>
      <label id={`${id}-label`} htmlFor={id} className="block text-sm font-semibold">Filtrar por categoria da lista</label>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-labelledby={`${id}-label ${id}-value`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-options` : undefined}
        aria-activedescendant={open && options[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
        className={`field mt-2 flex min-h-12 items-center gap-3 text-left hover:border-brand-300 ${value ? 'border-brand-300 bg-brand-50' : ''}`}
        onClick={() => {
          setActiveIndex(selectedIndex)
          setOpen(!open)
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setOpen(true)
            setActiveIndex((current) => !open ? selectedIndex : (current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
          } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()

            if (open) select(activeIndex)
            else {
              setActiveIndex(selectedIndex)
              setOpen(true)
            }
          } else if (open && (event.key === 'Home' || event.key === 'End')) {
            event.preventDefault()
            setActiveIndex(event.key === 'Home' ? 0 : options.length - 1)
          } else if (open && event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            close()
          } else if (event.key === 'Tab') close()
        }}
      >
        <Icon name="list" className="text-brand-700" />
        <span id={`${id}-value`} className="min-w-0 flex-1 [overflow-wrap:anywhere]">{selected.label}</span>
        <Icon name="chevron-right" className={`text-slate-500 ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      {open && (
        <div ref={panel} popover="manual" className="list-category-popover overflow-hidden rounded-xl border border-brand-200 bg-white text-slate-900 shadow-lg">
          <p className="shrink-0 border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">Categorias de listas</p>
          <div ref={listbox} id={`${id}-options`} role="listbox" tabIndex={-1} aria-labelledby={`${id}-label`} className="category-suggestions min-h-0 p-1">
            {options.map((option, index) => (
              <button
                key={option.value}
                id={`${id}-option-${index}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={option.value === value}
                className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50 ${index === activeIndex ? 'bg-brand-100 text-brand-900' : 'text-slate-700'}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(index)}
              >
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{option.label}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600">{option.count}</span>
                <span className="w-5 shrink-0">{option.value === value && <Icon name="check" className="text-brand-700" />}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
