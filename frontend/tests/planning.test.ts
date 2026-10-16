import assert from 'node:assert/strict'
import { test } from 'node:test'
import { planningApi } from '../src/services/planning.ts'

test('planejamento envia sessão, codifica nomes e rejeita gravações recusadas pela API', async () => {
  const originalFetch = globalThis.fetch
  const calls: { url: string; options?: RequestInit }[] = []
  let rejected = false

  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options })

    return new Response(JSON.stringify(rejected ? { error: { message: 'Já existe um cadastro com esse nome.' } } : { categories: ['Café / chá'], brands: [], template: { name: 'Meu modelo', items: [] } }), { status: rejected ? 409 : 200 })
  }

  try {
    assert.deepEqual((await planningApi.categories()).categories, ['Café / chá'])
    assert.equal(calls[0].options?.credentials, 'include')
    await planningApi.change('categories', 'Café / chá', 'Bebidas')
    assert.equal(calls[1].url, '/api/categories/Caf%C3%A9%20%2F%20ch%C3%A1')
    assert.equal(calls[1].options?.method, 'PATCH')
    assert.equal((calls[1].options?.headers as Record<string, string>)['X-Requested-With'], 'Listahub')
    assert.deepEqual(JSON.parse(String(calls[1].options?.body)), { name: 'Bebidas' })
    const template = { name: 'Meu modelo', items: [{ id: '25f171fa-b0e0-4a43-9b24-091742fa15c0', name: 'Arroz', category: 'Mercearia', quantity: 2, price: 18.9 }] }

    await planningApi.saveTemplate(template)
    assert.deepEqual(JSON.parse(String(calls[2].options?.body)), template)
    rejected = true
    await assert.rejects(planningApi.change('brands', 'Marca A', 'Marca B'), /Já existe/)
    await planningApi.template().catch(() => {})
    assert.equal(calls[4].options?.method, 'GET')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('cadastro de categorias de listas usa rotas próprias e codifica os nomes nas alterações', async () => {
  const originalFetch = globalThis.fetch
  const calls: { url: string; options?: RequestInit }[] = []

  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options })

    return new Response(JSON.stringify({ listCategories: ['Escola / faculdade', 'Sem categoria'] }), { status: 200 })
  }

  try {
    assert.deepEqual((await planningApi.listCategories()).listCategories, ['Escola / faculdade', 'Sem categoria'])
    await planningApi.createListCategory('Escola / faculdade')
    assert.equal(calls.at(-1)?.url, '/api/list-categories')
    assert.equal(calls.at(-1)?.options?.method, 'POST')
    assert.deepEqual(JSON.parse(String(calls.at(-1)?.options?.body)), { name: 'Escola / faculdade' })
    await planningApi.changeListCategory('Escola / faculdade', 'Educação')
    assert.equal(calls.at(-1)?.url, '/api/list-categories/Escola%20%2F%20faculdade')
    assert.equal(calls.at(-1)?.options?.method, 'PATCH')
    await planningApi.changeListCategory('Escola / faculdade')
    assert.equal(calls.at(-1)?.options?.method, 'DELETE')
    assert.equal(calls.at(-1)?.options?.body, undefined)
    assert.ok(calls.every((call) => call.options?.credentials === 'include'))
  } finally {
    globalThis.fetch = originalFetch
  }
})
