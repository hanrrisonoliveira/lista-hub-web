export type HomeRoute =
  | { view: 'dashboard' | 'completed' | 'archived' | 'templates' | 'list-categories' | 'categories' | 'brands' | 'profile' }
  | { view: 'list'; listId: string }
  | { view: 'template'; templateId: string }

export const homeRoutes = [
  { path: '/perfil', view: 'profile' },
  { path: '/visao-geral', view: 'dashboard' },
  { path: '/listas-finalizadas', view: 'completed' },
  { path: '/listas-arquivadas', view: 'archived' },
  { path: '/modelos', view: 'templates' },
  { path: '/modelos/:templateId', view: 'template' },
  { path: '/categorias-de-listas', view: 'list-categories' },
  { path: '/categorias', view: 'categories' },
  { path: '/marcas', view: 'brands' },
  { path: '/listas/:listId', view: 'list' },
] as const

export function homeRoutePath(route: HomeRoute): string {
  if (route.view === 'list') return `/listas/${encodeURIComponent(route.listId)}`
  if (route.view === 'template') return `/modelos/${encodeURIComponent(route.templateId)}`

  return homeRoutes.find((entry) => entry.view === route.view)!.path
}

export function legacyHistoryPath(search: string): string | null {
  const status = new URLSearchParams(search).get('status')

  return status === 'completed' || status === 'archived' ? homeRoutePath({ view: status }) : null
}
