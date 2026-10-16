import { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { Sidebar, type SidebarProps } from './Sidebar'

type ResponsiveNavigationProps = Omit<SidebarProps, 'onClose'>

export function ResponsiveNavigation(props: ResponsiveNavigationProps) {
  const selectedList = props.lists.find((list) => list.id === props.selectedId)
  const mobileTitle = props.isProfile ? 'Meu perfil' : props.isTemplate ? 'Lista padrão mensal'
    : props.isListCategories ? 'Categorias de listas' : props.isCategories ? 'Categorias de produtos'
      : props.isBrands ? 'Marcas de produtos'
        : props.historyView === 'completed' ? 'Listas finalizadas'
          : props.historyView === 'archived' ? 'Listas arquivadas'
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

  function closeBefore<Args extends unknown[]>(action: (...args: Args) => void) {
    return (...args: Args) => {
      closeMenu()
      action(...args)
    }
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
            onSelectBrands={closeBefore(props.onSelectBrands)}
            onSelectCategories={closeBefore(props.onSelectCategories)}
            onSelectListCategories={closeBefore(props.onSelectListCategories)}
            onSelectDashboard={closeBefore(props.onSelectDashboard)}
            onSelectHistory={closeBefore(props.onSelectHistory)}
            onSelectTemplate={closeBefore(props.onSelectTemplate)}
            onSelect={closeBefore(props.onSelect)}
            onCreate={closeBefore(props.onCreate)}
          />
        </div>
      </dialog>
    </>
  )
}
