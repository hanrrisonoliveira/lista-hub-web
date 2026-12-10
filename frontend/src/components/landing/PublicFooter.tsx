import { Link } from 'react-router-dom'

export function PublicFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-6 text-sm text-muted sm:px-8">
        <p>© {new Date().getFullYear()} Lista Hub</p>
        <nav aria-label="Links institucionais" className="flex gap-2">
          <Link to="/privacidade" className="inline-flex min-h-11 items-center px-2 font-semibold hover:text-ink">Privacidade</Link>
          <Link to="/login" className="inline-flex min-h-11 items-center px-2 font-semibold hover:text-ink">Entrar</Link>
        </nav>
      </div>
    </footer>
  )
}
