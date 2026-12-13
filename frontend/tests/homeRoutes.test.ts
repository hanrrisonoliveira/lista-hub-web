import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMemoryRouter, matchRoutes } from 'react-router-dom'
import { legacyHistoryPath, homeRoutePath, homeRoutes } from '../src/services/homeRoutes.ts'
import type { HomeRoute } from '../src/services/homeRoutes.ts'

test('React Router reconhece telas e o ID de uma lista em URLs sem hash', () => {
  const routes: HomeRoute[] = [
    { view: 'dashboard' }, { view: 'templates' }, { view: 'brands' }, { view: 'categories' }, { view: 'profile' },
    { view: 'completed' }, { view: 'archived' },
    { view: 'list-categories' },
    { view: 'template', templateId: '25f171fa-b0e0-4a43-9b24-091742fa15c0' },
    { view: 'list', listId: '71b9da8f-bc4f-4bd1-b076-d27769da2189' },
  ]

  for (const route of routes) {
    const path = homeRoutePath(route)
    const matches = matchRoutes([...homeRoutes], path)!

    assert.ok(!path.includes('#'))
    assert.equal(matches.at(-1)?.route.view, route.view)
    if (route.view === 'list') assert.equal(matches.at(-1)?.params.listId, route.listId)
    if (route.view === 'template') assert.equal(matches.at(-1)?.params.templateId, route.templateId)
  }

  assert.equal(matchRoutes([...homeRoutes], '/listas/'), null)
  assert.equal(matchRoutes([...homeRoutes], '/listas/abc/extra'), null)
  assert.equal(matchRoutes([...homeRoutes], '/desconhecido'), null)
})

test('histórico de compras usa páginas próprias e preserva Voltar e Avançar', async () => {
  const router = createMemoryRouter([...homeRoutes], { initialEntries: ['/visao-geral'] })

  try {
    assert.equal(router.state.matches.at(-1)?.route.view, 'dashboard')

    for (const view of ['completed', 'archived'] as const) {
      await router.navigate(homeRoutePath({ view }))
      assert.notEqual(router.state.location.pathname, '/visao-geral')
      assert.equal(router.state.location.search, '')
      assert.equal(router.state.matches.at(-1)?.route.view, view)
      const reloaded = createMemoryRouter([...homeRoutes], { initialEntries: [router.state.location.pathname] })

      assert.equal(reloaded.state.matches.at(-1)?.route.view, view)
      reloaded.dispose()
    }

    await router.navigate(-1)
    assert.equal(router.state.location.pathname, '/listas-finalizadas')
    await router.navigate(1)
    assert.equal(router.state.location.pathname, '/listas-arquivadas')
    await router.navigate('/listas/compra')
    await router.navigate(homeRoutePath({ view: 'dashboard' }))
    assert.equal(router.state.location.search, '')
    assert.equal(router.state.location.pathname, '/visao-geral')
  } finally {
    router.dispose()
  }
})

test('links antigos de filtros apontam para as novas páginas de histórico', () => {
  assert.equal(legacyHistoryPath('?status=completed'), '/listas-finalizadas')
  assert.equal(legacyHistoryPath('?status=archived'), '/listas-arquivadas')
  assert.equal(legacyHistoryPath('?status=active'), null)
  assert.equal(legacyHistoryPath('?status=invalido'), null)
  assert.equal(legacyHistoryPath(''), null)
})

test('histórico do React Router permite voltar, avançar e substituir a rota no logout', async () => {
  const router = createMemoryRouter([
    ...homeRoutes, { path: '/login' },
  ], { initialEntries: ['/visao-geral'] })

  try {
    await router.navigate('/listas/arroz')
    assert.equal(router.state.location.pathname, '/listas/arroz')
    assert.equal(router.state.matches.at(-1)?.params.listId, 'arroz')
    await router.navigate(-1)
    assert.equal(router.state.location.pathname, '/visao-geral')
    await router.navigate(1)
    assert.equal(router.state.location.pathname, '/listas/arroz')
    await router.navigate('/login', { replace: true, state: null })
    assert.equal(router.state.location.pathname, '/login')
    assert.equal(router.state.location.hash, '')
    assert.equal(router.state.location.state, null)
    await router.navigate(-1)
    assert.equal(router.state.location.pathname, '/visao-geral')
  } finally {
    router.dispose()
  }
})
