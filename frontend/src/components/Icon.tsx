interface IconProps {
  name:
    | 'basket'
    | 'plus'
    | 'check'
    | 'warning'
    | 'wallet'
    | 'search'
    | 'leaf'
    | 'arrow'
    | 'chevron-right'
    | 'list'
    | 'close'
    | 'edit'
    | 'menu'
    | 'trash'
    | 'archive'
    | 'home'
    | 'user'
  className?: string
}

const paths: Record<IconProps['name'], string> = {
  basket: 'M3 9h18l-2 11H5L3 9Zm4 0 5-7 5 7M9 13v3m6-3v3M2 9h20',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12 4 4L19 6',
  warning: 'M12 3 2 21h20L12 3Zm0 6v5m0 3v1',
  wallet: 'M20 8V5H4v15h16V8H4m12 4h5v4h-5v-4Z',
  search: 'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  leaf: 'M20 3C8 2 3 7 5 15c8 5 16-1 15-12ZM4 21 15 9',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  'chevron-right': 'm9 6 6 6-6 6',
  list: 'm3 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2M10 6h11M10 12h11M10 18h11',
  close: 'm6 6 12 12M6 18 18 6',
  edit: 'm14 5 5 5M4 20l5-1L21 7l-5-5L4 14v6Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  archive: 'M3 3h18v5H3V3Zm2 5v13h14V8M9 12h6',
  home: 'M3 11 12 4l9 7v9h-6v-6H9v6H3v-9Z',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0',
}

export function Icon({ name, className = '' }: IconProps) {
  return (
    <svg
      className={`size-5 shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
