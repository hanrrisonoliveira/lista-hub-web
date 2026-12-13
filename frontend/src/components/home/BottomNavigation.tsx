import { Link } from 'react-router-dom'
import { Icon } from '../Icon'

interface BottomNavigationProps {
  isDashboard: boolean
  isTemplate: boolean
  isProfile: boolean
  menuOpen: boolean
  onSelectDashboard: () => void
  onSelectTemplate: () => void
  onOpenMenu: () => void
}

export function BottomNavigation({
  isDashboard,
  isTemplate,
  isProfile,
  menuOpen,
  onSelectDashboard,
  onSelectTemplate,
  onOpenMenu,
}: BottomNavigationProps) {
  return (
    <nav aria-label="Navegação rápida" className="bottom-navigation lg:hidden">
      <button type="button" className="bottom-nav-item" aria-current={isDashboard ? 'page' : undefined} onClick={onSelectDashboard}>
        <span className="bottom-nav-icon"><Icon name="home" /></span>
        Visão geral
      </button>
      <button type="button" className="bottom-nav-item" aria-current={isTemplate ? 'page' : undefined} onClick={onSelectTemplate}>
        <span className="bottom-nav-icon"><Icon name="basket" /></span>
        Modelos
      </button>
      <Link to="/perfil" className="bottom-nav-item" aria-current={isProfile ? 'page' : undefined}>
        <span className="bottom-nav-icon"><Icon name="user" /></span>
        Perfil
      </Link>
      <button
        type="button"
        className="bottom-nav-item"
        aria-expanded={menuOpen}
        aria-controls="mobile-navigation"
        aria-haspopup="dialog"
        onClick={onOpenMenu}
      >
        <span className="bottom-nav-icon"><Icon name="menu" /></span>
        Menu
      </button>
    </nav>
  )
}
