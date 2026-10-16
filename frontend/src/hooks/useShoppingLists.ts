import { useCallback, useEffect, useRef, useState } from 'react'
import { listsApi } from '../services/lists'
import type { ListAction } from '../services/listLifecycle'
import { swapProductBrand } from '../services/productBrands'
import type { MonthlyTemplate, ShoppingItem, ShoppingList } from '../types/shopping'

export function useShoppingLists(onItemsSaved?: (items: ShoppingItem[]) => void, selectedId: string | null = null, onCategorySaved?: (category: string) => void) {
  const [lists, setLists] = useState<ShoppingList[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadingError, setLoadingError] = useState('')
  const clearError = useCallback(() => setError(''), [])
  const [retry, setRetry] = useState(0)
  const active = useRef(true)
  const locked = useRef(false)
  const selectedList = lists.find((list) => list.id === selectedId) ?? null

  useEffect(() => {
    active.current = true
    let current = true

    setLoading(true)
    setLoadingError('')
    setError('')
    listsApi
      .all()
      .then(({ lists }) => {
        if (current) setLists(lists)
      })
      .catch((e: unknown) => {
        if (current)
          setLoadingError(e instanceof Error ? e.message : 'Não foi possível carregar suas listas.')
      })
      .finally(() => {
        if (current) setLoading(false)
      })

    return () => {
      current = false
      active.current = false
    }
  }, [retry])

  async function mutate<T>(work: () => Promise<T>): Promise<T> {
    if (locked.current) throw new Error('Aguarde a operação em andamento.')
    locked.current = true
    setBusy(true)
    setError('')

    try {
      return await work()
    } catch (e) {
      if (active.current)
        setError(e instanceof Error ? e.message : 'Não foi possível salvar os dados.')
      throw e
    } finally {
      locked.current = false
      if (active.current) setBusy(false)
    }
  }

  function accept(list: ShoppingList) {
    if (active.current) {
      setLists((current) => current.map((entry) => (entry.id === list.id ? list : entry)))
      onItemsSaved?.(list.items)
      if (!list.completedAt) onCategorySaved?.(list.category)
    }
  }

  const create = (name: string, items: Omit<ShoppingItem, 'id' | 'purchased' | 'purchasedQuantity'>[] = [], category?: string) =>
    mutate(async () => {
      const { list } = await listsApi.create(name, items, category)

      if (active.current) {
        setLists((current) => [...current, list])
        onItemsSaved?.(list.items)
        onCategorySaved?.(list.category)
      }

      return list.id
    })
  const updateItem = (
    id: string,
    data: Partial<ShoppingItem> | { brand?: string | null; alternativeBrand?: string | null },
  ) =>
    mutate(async () => {
      if (!selectedList) throw new Error('Selecione uma lista.')
      accept((await listsApi.updateItem(selectedList.id, id, data)).list)
    })

  async function replace(field: 'category' | 'brand', current: string, next?: string) {
    await mutate(async () => {
      for (const list of lists)
        if (!list.completedAt)
          for (const item of list.items) {
            const data =
              field === 'category'
                ? item.category === current
                  ? { category: next! }
                  : null
                : {
                  ...(item.brand?.toLocaleLowerCase('pt-BR') === current.toLocaleLowerCase('pt-BR')
                    ? { brand: next ?? null }
                    : {}),
                  ...(item.alternativeBrand?.toLocaleLowerCase('pt-BR') ===
                  current.toLocaleLowerCase('pt-BR')
                    ? { alternativeBrand: next ?? null }
                    : {}),
                }

            if (data && Object.keys(data).length)
              accept((await listsApi.updateItem(list.id, item.id, data)).list)
          }
    })
  }

  return {
    lists,
    selectedList,
    loading,
    busy,
    transitionList: (id: string, action: ListAction) =>
      mutate(async () => {
        accept((await listsApi.transition(id, action)).list)
      }),
    error,
    loadingError,
    clearError,
    reload: () => setRetry((value) => value + 1),
    createList: (name: string, category?: string) => create(name, [], category),
    createFromTemplate: (template: MonthlyTemplate, name: string, category?: string) =>
      create(
        name,
        template.items.map(({ id: _id, ...item }) => item),
        category,
      ),
    addItem: (item: Omit<ShoppingItem, 'id' | 'purchased' | 'purchasedQuantity'>) =>
      mutate(async () => {
        if (!selectedList) throw new Error('Selecione uma lista.')
        accept((await listsApi.addItem(selectedList.id, item)).list)
      }),
    renameItem: (id: string, name: string) => updateItem(id, { name }),
    editItem: updateItem,
    renameList: (name: string, category?: string) =>
      mutate(async () => {
        if (!selectedList) throw new Error('Selecione uma lista.')
        accept((await listsApi.update(selectedList.id, { name, ...(category !== undefined ? { category } : {}) })).list)
      }),
    toggleItem: (id: string) =>
      updateItem(id, { purchased: !selectedList?.items.find((item) => item.id === id)?.purchased }),
    useAlternativeBrand: (id: string) => {
      const item = selectedList?.items.find((item) => item.id === id)

      if (!item || item.purchased) return Promise.resolve()
      const swapped = swapProductBrand(item)

      return updateItem(id, {
        brand: swapped.brand ?? null,
        alternativeBrand: swapped.alternativeBrand ?? null,
      })
    },
    setBudget: (budget: number) =>
      mutate(async () => {
        if (!selectedList) throw new Error('Selecione uma lista.')
        accept((await listsApi.update(selectedList.id, { budget })).list)
      }),
    removeList: (id: string) =>
      mutate(async () => {
        await listsApi.remove(id)

        if (active.current) {
          setLists((current) => current.filter((list) => list.id !== id))
        }
      }),
    removeItem: (id: string) =>
      mutate(async () => {
        if (!selectedList) throw new Error('Selecione uma lista.')
        await listsApi.removeItem(selectedList.id, id)
        if (active.current)
          setLists((current) =>
            current.map((list) =>
              list.id === selectedList.id
                ? { ...list, items: list.items.filter((item) => item.id !== id) }
                : list,
            ),
          )
      }),
    replaceCategory: (current: string, next: string) => replace('category', current, next),
    replaceBrand: (current: string, next?: string) => replace('brand', current, next),
  }
}
