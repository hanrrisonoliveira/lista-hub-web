export type HomeRoute =
  | { view: 'dashboard' | 'template' | 'categories' | 'brands' | 'profile' }
  | { view: 'list'; listId: string }

export const homeRoutes = [
  { path: '/perfil', view: 'profile' },
  { path: '/visao-geral', view: 'dashboard' },
  { path: '/modelo-mensal', view: 'template' },
  { path: '/categorias', view: 'categories' },
  { path: '/marcas', view: 'brands' },
  { path: '/listas/:listId', view: 'list' },
] as const

export function homeRoutePath(route: HomeRoute): string {
  if (route.view === 'list') return `/listas/${encodeURIComponent(route.listId)}`

  return homeRoutes.find((entry) => entry.view === route.view)!.path
}
