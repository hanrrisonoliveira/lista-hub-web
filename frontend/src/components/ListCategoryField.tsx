import { useCallback, useId, useRef, useState } from 'react'
import { mergeCategories, normalizeCategory } from '../services/categoryStorage'
import { Icon } from './Icon'
import { useAnchoredPopover } from '../hooks/useAnchoredPopover'
import { useActiveOptionScroll } from '../hooks/useActiveOptionScroll'

interface ListCategoryFieldProps {
  categories: string[]
  defaultValue?: string
  disabled?: boolean
}

export function ListCategoryField({ categories, defaultValue = '', disabled }: ListCategoryFieldProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const pointerType = useRef('')
  const panel = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLDivElement>(null)
  const options = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState(defaultValue)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const query = normalizeCategory(value).toLocaleLowerCase('pt-BR')
  const available = mergeCategories(categories)
  const searchQuery = normalizeCategory(search).toLocaleLowerCase('pt-BR')
  const suggestions = available.filter((category) => category.toLocaleLowerCase('pt-BR').includes(searchQuery))
  const expanded = open && !disabled
  const isNew = query && !available.some((category) => category.toLocaleLowerCase('pt-BR') === query)

  const closeSuggestions = useCallback(() => {
    setOpen(false)
    setActiveIndex(-1)
    setSearch('')
  }, [])

  useAnchoredPopover(expanded, input, panel, field, closeSuggestions)

  useActiveOptionScroll(expanded, activeIndex, options)

  function select(category: string, touch = false) {
    if (touch) toggle.current?.focus({ preventScroll: true })
    else input.current?.focus()
    setValue(category)
    closeSuggestions()
  }

  return (
    <div ref={field} onPointerDownCapture={(event) => { pointerType.current = event.pointerType }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        closeSuggestions()
      }
    }}>
      <label htmlFor={id} className="block text-sm font-semibold">Categoria da lista <span className="font-normal text-slate-600">(opcional)</span></label>
      <div className="relative mt-2">
        <input
          ref={input}
          id={id}
          name="listCategory"
          className="field pr-12"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? `${id}-suggestions` : undefined}
          aria-activedescendant={expanded && suggestions[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setSearch(event.target.value)
            setOpen(true)
            setActiveIndex(-1)
          }}
          onFocus={() => {
            setSearch('')
            setOpen(true)
          }}
          onClick={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              setOpen(true)
              setActiveIndex((current) => {
                if (!suggestions.length) return -1
                if (!expanded || current < 0) return event.key === 'ArrowDown' ? 0 : suggestions.length - 1

                return (current + (event.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length
              })
            } else if (event.key === 'Enter' && expanded && suggestions[activeIndex]) {
              event.preventDefault()
              select(suggestions[activeIndex])
            } else if (event.key === 'Escape' && expanded) {
              event.preventDefault()
              event.stopPropagation()
              closeSuggestions()
            } else if (event.key === 'Tab') {
              closeSuggestions()
            }
          }}
          disabled={disabled}
          maxLength={80}
          autoComplete="off"
          placeholder="Ex.: Mercado, Escola ou Casa"
          aria-describedby={`${id}-hint`}
        />
        <button
          ref={toggle}
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label={expanded ? 'Fechar sugestões de categorias' : 'Mostrar sugestões de categorias'}
          aria-expanded={expanded}
          aria-controls={expanded ? `${id}-suggestions` : undefined}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-600 hover:bg-brand-50 hover:text-brand-700"
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={(event) => {
            if (event.pointerType === 'touch' || event.pointerType === 'pen') {
              event.currentTarget.focus({ preventScroll: true })
            }
          }}
          onClick={(event) => {
            // Browsing suggestions on touch must not summon the software keyboard.
            const touch = event.detail !== 0 && (pointerType.current === 'touch' || pointerType.current === 'pen')

            if (!touch) input.current?.focus()
            setSearch('')
            setOpen(!expanded)
            setActiveIndex(-1)
          }}
        >
          <Icon name="chevron-right" className={expanded ? '-rotate-90' : 'rotate-90'} />
        </button>
        {expanded && (
          <div ref={panel} popover="manual" className="list-category-popover overflow-hidden rounded-xl border border-brand-200 bg-white text-slate-900 shadow-lg">
            <p className="shrink-0 border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">Categorias de listas</p>
            <div ref={options} id={`${id}-suggestions`} role="listbox" tabIndex={-1} aria-label="Sugestões de categorias de listas" className="category-suggestions min-h-0 p-1">
              {suggestions.map((category, index) => (
                <button
                  key={category}
                  id={`${id}-option-${index}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={value === category}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50 ${index === activeIndex ? 'bg-brand-100 text-brand-900' : 'text-slate-700'}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={(event) => select(category, event.detail !== 0 && (pointerType.current === 'touch' || pointerType.current === 'pen'))}
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">{category}</span>
                  {value === category && <Icon name="check" className="text-brand-700" />}
                </button>
              ))}
            </div>
            {!suggestions.length && <p className="px-4 pb-3 text-sm text-slate-600">{query ? 'Nenhuma categoria encontrada.' : 'Você ainda não cadastrou categorias.'}</p>}
            {isNew && <p className="flex items-start gap-2 border-t border-slate-100 bg-brand-50 px-3 py-3 text-sm text-brand-900"><Icon name="plus" /><span>A categoria <strong className="[overflow-wrap:anywhere]">{normalizeCategory(value)}</strong> será cadastrada ao salvar a lista.</span></p>}
          </div>
        )}
      </div>
      <p id={`${id}-hint`} className="mt-2 text-xs leading-5 text-slate-600">
        Digite uma categoria ou reutilize uma sugestão para filtrar suas listas depois. Se deixar em branco, a lista ficará sem categoria.
      </p>
    </div>
  )
}
