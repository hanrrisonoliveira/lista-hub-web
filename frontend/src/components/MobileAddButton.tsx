import { Icon } from './Icon'

interface MobileAddButtonProps {
  label: string
  onClick: () => void
  disabled?: boolean
}

export function MobileAddButton({ label, onClick, disabled }: MobileAddButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className="primary-button mobile-add-button sm:hidden"
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name="plus" />
    </button>
  )
}
