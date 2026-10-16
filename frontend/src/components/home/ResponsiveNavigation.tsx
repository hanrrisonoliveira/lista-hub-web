import { useEffect, useRef, useState } from 'react'
import type { ShoppingList } from '../../types/shopping'
import { Icon } from '../Icon'
import { Sidebar } from './Sidebar'

interface ResponsiveNavigationProps {
  userName: string
  lists: ShoppingList[]
  selectedId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  isTemplate: boolean
  templateCount: number
  onSelectTemplate: () => void
  isDashboard: boolean
  onSelectDashboard: () => void
  isCategories: boolean
  onSelectCategories: () => void
  isBrands: boolean
  onSelectBrands: () => void
  isProfile: boolean
}

export function ResponsiveNavigation(props: ResponsiveNavigationProps) {
  const selectedList = props.lists.find((list) => list.id === props.selectedId)
  const mobileTitle = props.isProfile ? 'Meu perfil' : props.isTemplate ? 'Lista padrão mensal'
    : props.isCategories ? 'Categorias'
      : props.isBrands ? 'Marcas'
        : !props.isDashboard ? selectedList?.name : undefined
  const menu = useRef<HTMLDialogElement>(null)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)')

    function closeOnDesktop() {
      if (desktop.matches) menu.current?.close()
    }

    desktop.addEventListener('change', closeOnDesktop)

    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  function openMenu() {
    menu.current?.showModal()
    setIsOpen(true)
  }

  function closeMenu() {
    menu.current?.close()
    setIsOpen(false)
  }

  return (
    <>
      <div className="hidden lg:block">
        <Sidebar {...props} />
      </div>
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-5 py-3 lg:hidden">
        <button
          type="button"
          className="icon-button"
          aria-label="Abrir menu de navegação"
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          aria-haspopup="dialog"
          onClick={openMenu}
        >
          <Icon name="menu" className="size-6" />
        </button>
        {mobileTitle && (
          <button
            type="button"
            className="icon-button sm:hidden"
            aria-label="Voltar à visão geral"
            onClick={props.onSelectDashboard}
          >
            <Icon name="arrow" className="rotate-180" />
          </button>
        )}
        {mobileTitle && (
          <span className="min-w-0 flex-1 truncate font-bold sm:hidden" title={mobileTitle}>
            {mobileTitle}
          </span>
        )}
        <span className={`${mobileTitle ? 'hidden sm:flex' : 'flex'} items-center gap-2 text-xl font-extrabold tracking-tight`}>
          <Icon name="basket" className="size-6 text-brand-700" />
          Lista<span className="-ml-2 text-brand-700">Hub.</span>
        </span>
      </div>
      <dialog
        ref={menu}
        id="mobile-navigation"
        aria-label="Menu de navegação"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu()
        }}
        className="navigation-dialog fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-slate-900 backdrop:bg-slate-950/40"
      >
        <div className="navigation-panel h-full w-80 max-w-[90vw] shadow-xl">
          <Sidebar
            {...props}
            onClose={closeMenu}
            onSelectBrands={() => {
              closeMenu()
              props.onSelectBrands()
            }}
            onSelectCategories={() => {
              closeMenu()
              props.onSelectCategories()
            }}
            onSelectDashboard={() => {
              closeMenu()
              props.onSelectDashboard()
            }}
            onSelectTemplate={() => {
              closeMenu()
              props.onSelectTemplate()
            }}
            onSelect={(id) => {
              closeMenu()
              props.onSelect(id)
            }}
            onCreate={() => {
              closeMenu()
              props.onCreate()
            }}
          />
        </div>
      </dialog>
    </>
  )
}
