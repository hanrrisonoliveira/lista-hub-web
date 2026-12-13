import { useCallback, useEffect, useRef, useState } from 'react'
import { planningApi } from '../services/planning'
import { mergeBrands } from '../services/brandNames'
import { mergeCategories } from '../services/categoryNames'
import type { ListTemplate, ListType, NewTemplate, RecurringItem } from '../types/shopping'

export type CategoriesByType = Record<ListType, string[]>

async function loadPlanning() {
  const [market, shopping, checklist, brands, templates, listCategories] = await Promise.all([
    planningApi.categories('MARKET'), planningApi.categories('SHOPPING'), planningApi.categories('CHECKLIST'),
    planningApi.brands(), planningApi.templates(), planningApi.listCategories(),
  ])
  const categories: CategoriesByType = {
    MARKET: market.categories, SHOPPING: shopping.categories, CHECKLIST: checklist.categories,
  }

  return { categories, ...brands, ...templates, ...listCategories }
}

export function usePlanning() {
  const [categories, setCategories] = useState<CategoriesByType>({ MARKET: [], SHOPPING: [], CHECKLIST: [] })
  const [listCategories, setListCategories] = useState<string[]>([])
  const [brands, setBrands] = useState<string[]>([])
  const [templates, setTemplates] = useState<ListTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadingError, setLoadingError] = useState('')
  const clearError = useCallback(() => setError(''), [])
  const [retry, setRetry] = useState(0)
  const active = useRef(false)
  const locked = useRef(false)
  const accept = useCallback((data: Awaited<ReturnType<typeof loadPlanning>>) => {
    setCategories(data.categories)
    setListCategories(data.listCategories)
    setBrands(data.brands)
    setTemplates(data.templates)
  }, [])

  async function refresh() {
    const data = await loadPlanning()

    if (active.current) accept(data)
  }

  useEffect(() => {
    active.current = true
    let current = true

    setLoading(true)
    setLoadingError('')
    setError('')
    loadPlanning()
      .then((data) => { if (current) accept(data) })
      .catch((e: unknown) => {
        if (current) setLoadingError(e instanceof Error ? e.message : 'Não foi possível carregar seus dados.')
      })
      .finally(() => {
        if (current) setLoading(false)
      })

    return () => { current = false; active.current = false }
  }, [retry, accept])

  async function mutate(work: () => Promise<void>) {
    if (locked.current) throw new Error('Aguarde a operação em andamento.')
    locked.current = true
    setBusy(true)
    setError('')

    try {
      await work()
    } catch (e) {
      if (active.current) setError(e instanceof Error ? e.message : 'Não foi possível salvar os dados.')
      throw e
    } finally {
      locked.current = false
      if (active.current) setBusy(false)
    }
  }

  const rememberItemLabels = (items: Pick<RecurringItem, 'category' | 'brand' | 'alternativeBrand'>[], type: ListType = 'MARKET') => {
    if (!active.current) return
    // List and template writes also persist these labels in the account's catalog.
    setCategories((current) => ({
      ...current, [type]: mergeCategories([...current[type], ...items.map((item) => item.category)]),
    }))
    setBrands((current) => mergeBrands([
      ...current,
      ...items.flatMap((item) => [item.brand, item.alternativeBrand])
        .filter((name): name is string => Boolean(name)),
    ]))
  }

  const save = (next: ListTemplate) => mutate(async () => {
    const { template } = await planningApi.saveTemplate(next)

    if (!active.current) return
    setTemplates((current) => current.map((entry) => entry.id === template.id ? template : entry))
    rememberItemLabels(template.items, template.type)
  })

  return {
    categories, listCategories, brands, templates, loading, busy, error, loadingError, clearError,
    rememberListCategory: (category: string) => {
      if (active.current) setListCategories((current) => mergeCategories([...current, category]))
    },
    createListCategory: (name: string) => mutate(async () => {
      const data = await planningApi.createListCategory(name)

      if (active.current) setListCategories(data.listCategories)
    }),
    changeListCategory: (name: string, next?: string) => mutate(async () => {
      const data = await planningApi.changeListCategory(name, next)

      if (active.current) setListCategories(data.listCategories)
    }),
    rememberItemLabels,
    reload: () => setRetry((value) => value + 1),
    orderCategories: (names: string[], type: ListType) => mutate(async () => {
      const data = await planningApi.orderCategories(names, type)

      if (active.current) setCategories((current) => ({ ...current, [type]: data.categories }))
    }),
    create: (kind: 'categories' | 'brands', name: string, type: ListType = 'MARKET') => mutate(async () => {
      const data = await planningApi.create(kind, name, type)

      if (active.current) {
        if (kind === 'categories') setCategories((current) => ({ ...current, [type]: data.categories }))
        else setBrands(data.brands)
      }
    }),
    change: (kind: 'categories' | 'brands', name: string, next?: string, type: ListType = 'MARKET') => mutate(async () => {
      await planningApi.change(kind, name, next, type)
      await refresh()
    }),
    createTemplate: async (input: NewTemplate) => {
      let id = ''

      await mutate(async () => {
        const { template } = await planningApi.createTemplate(input)

        id = template.id
        if (!active.current) return
        setTemplates((current) => [...current, template])
        rememberItemLabels(template.items, template.type)
      })

      return id
    },
    renameTemplate: (template: ListTemplate, name: string) => save({ ...template, name }),
    removeTemplate: (id: string) => mutate(async () => {
      await planningApi.removeTemplate(id)
      if (active.current) setTemplates((current) => current.filter((template) => template.id !== id))
    }),
    saveItem: (template: ListTemplate, item: Omit<RecurringItem, 'id'>, id?: string) => save({
      ...template,
      items: id ? template.items.map((existing) => existing.id === id ? { ...item, id } : existing) : [...template.items, { ...item, id: crypto.randomUUID() }],
    }),
    removeItem: (template: ListTemplate, id: string) => save({ ...template, items: template.items.filter((item) => item.id !== id) }),
  }
}
