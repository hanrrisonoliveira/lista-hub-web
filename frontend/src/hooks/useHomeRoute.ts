import { useCallback, useMemo } from 'react'
import { matchRoutes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { homeRoutePath, homeRoutes } from '../services/homeRoutes'
import type { HomeRoute } from '../services/homeRoutes'

export function useHomeRoute() {
  const location = useLocation()
  const routerNavigate = useNavigate()
  const { listId, templateId } = useParams<{ listId: string; templateId: string }>()
  const route = useMemo<HomeRoute>(() => {
    if (listId) return { view: 'list', listId }
    if (templateId) return { view: 'template', templateId }
    const view = matchRoutes([...homeRoutes], location.pathname)?.at(-1)?.route.view

    return { view: view && view !== 'list' && view !== 'template' ? view : 'dashboard' }
  }, [location.pathname, listId, templateId])

  const navigate = useCallback((next: HomeRoute, replace = false) => {
    const path = homeRoutePath(next)

    if (`${location.pathname}${location.search}` !== path) void routerNavigate(path, { replace })
  }, [location.pathname, location.search, routerNavigate])

  return { route, navigate }
}
