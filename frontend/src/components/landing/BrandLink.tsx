import { Link } from 'react-router-dom'
import { Icon } from '../Icon'

export function BrandLink() {
  return (
    <Link to="/" className="flex min-h-11 items-center gap-2 font-display text-xl font-extrabold tracking-tight text-ink">
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-on-primary">
        <Icon name="basket" className="size-5" />
      </span>
      Lista<span className="-ml-2 text-primary">Hub</span>
    </Link>
  )
}
