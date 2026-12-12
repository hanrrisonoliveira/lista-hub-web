import { useCallback, useEffect, useRef, useState } from 'react'
import { planningApi } from '../services/planning'
import { mergeBrands } from '../services/brandNames'
import { mergeCategories } from '../services/categoryNames'
import type { MonthlyTemplate, RecurringItem } from '../types/shopping'

async function loadPlanning() {
  const [categories, brands, template, listCategories] = await Promise.all([
    planningApi.categories(), planningApi.brands(), planningApi.template(), planningApi.listCategories(),
  ])

  return { ...categories, ...brands, ...template, ...listCategories }
}

export function usePlanning() {
  const [categories, setCategories] = useState<string[]>([])
  const [listCategories, setListCategories] = useState<string[]>([])
  const [brands, setBrands] = useState<string[]>([])
  const [template, setTemplate] = useState<MonthlyTemplate>({ name: 'Produtos do mês', items: [] })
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
    setTemplate(data.template)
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

  const save = (next: MonthlyTemplate) => mutate(async () => {
    await planningApi.saveTemplate(next)
    await refresh()
  })

  return {
    categories, listCategories, brands, template, loading, busy, error, loadingError, clearError,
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
    rememberItemLabels: (items: Pick<RecurringItem, 'category' | 'brand' | 'alternativeBrand'>[]) => {
      if (!active.current) return
      // List writes also persist these labels in the account's catalog.
      setCategories((current) => mergeCategories([...current, ...items.map((item) => item.category)]))
      setBrands((current) => mergeBrands([
        ...current,
        ...items.flatMap((item) => [item.brand, item.alternativeBrand])
          .filter((name): name is string => Boolean(name)),
      ]))
    },
    reload: () => setRetry((value) => value + 1),
    orderCategories: (names: string[]) => mutate(async () => {
      const data = await planningApi.orderCategories(names)

      if (active.current) setCategories(data.categories)
    }),
    create: (kind: 'categories' | 'brands', name: string) => mutate(async () => {
      const data = await planningApi.create(kind, name)

      if (active.current) {
        if (kind === 'categories') setCategories(data.categories)
        else setBrands(data.brands)
      }
    }),
    change: (kind: 'categories' | 'brands', name: string, next?: string) => mutate(async () => {
      await planningApi.change(kind, name, next)
      await refresh()
    }),
    saveItem: (item: Omit<RecurringItem, 'id'>, id?: string) => save({
      ...template,
      items: id ? template.items.map((existing) => existing.id === id ? { ...item, id } : existing) : [...template.items, { ...item, id: crypto.randomUUID() }],
    }),
    removeItem: (id: string) => save({ ...template, items: template.items.filter((item) => item.id !== id) }),
  }
}
