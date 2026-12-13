import { useCallback, useEffect, useRef, useState } from 'react'
import { listsApi } from '../services/lists'
import type { ListAction } from '../services/listLifecycle'
import { swapProductBrand } from '../services/productBrands'
import type { ListTemplate, ListType, ShoppingItem, ShoppingList } from '../types/shopping'

export function useShoppingLists(onItemsSaved?: (items: ShoppingItem[], type: ListType) => void, selectedId: string | null = null, onCategorySaved?: (category: string) => void) {
  const [lists, setLists] = useState<ShoppingList[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadingError, setLoadingError] = useState('')
  const clearError = useCallback(() => setError(''), [])
  const [retry, setRetry] = useState(0)
  const active = useRef(true)
  const locked = useRef(false)
  // Checkbox toggles skip the global lock: they update the screen at once and
  // are sent one at a time, so a slow connection never blocks the next tap.
  const toggleQueue = useRef<Promise<unknown>>(Promise.resolve())
  const pendingToggles = useRef(0)
  const selectedList = lists.find((list) => list.id === selectedId) ?? null
  const detailsPending = selectedList?.itemsLoaded === false ? selectedList.id : null

  useEffect(() => {
    if (!detailsPending) return
    let current = true

    // Closed lists arrive without items; load them when the list is opened.
    listsApi
      .get(detailsPending)
      .then(({ list }) => {
        if (current) setLists((lists) => lists.map((entry) => (entry.id === list.id ? list : entry)))
      })
      .catch((e: unknown) => {
        if (current) setError(e instanceof Error ? e.message : 'Não foi possível carregar os produtos da lista.')
      })

    return () => { current = false }
  }, [detailsPending])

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
      // Let queued toggles reach the server first so this answer includes them.
      await toggleQueue.current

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
      onItemsSaved?.(list.items, list.type)
      if (!list.completedAt) onCategorySaved?.(list.category)
    }
  }

  const create = (name: string, items: Omit<ShoppingItem, 'id' | 'purchased' | 'purchasedQuantity'>[] = [], category?: string, type?: ListType) =>
    mutate(async () => {
      const { list } = await listsApi.create(name, items, category, type)

      if (active.current) {
        setLists((current) => [...current, list])
        onItemsSaved?.(list.items, list.type)
        onCategorySaved?.(list.category)
      }

      return list.id
    })
  const updateItem = (
    id: string,
    data: Partial<ShoppingItem> | Partial<Omit<ShoppingItem, 'brand' | 'alternativeBrand' | 'note'>> & { brand?: string | null; alternativeBrand?: string | null; note?: string | null },
  ) =>
    mutate(async () => {
      if (!selectedList) throw new Error('Selecione uma lista.')
      accept((await listsApi.updateItem(selectedList.id, id, data)).list)
    })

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
    createList: (name: string, category?: string, type?: ListType) => create(name, [], category, type),
    createFromTemplate: (template: ListTemplate, name: string, category?: string) =>
      create(
        name,
        template.items.map(({ id: _id, ...item }) => item),
        category,
        template.type,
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
    toggleItem: (id: string) => {
      const listId = selectedList?.id
      const item = selectedList?.items.find((entry) => entry.id === id)

      if (!listId || !item) return Promise.reject(new Error('Selecione uma lista.'))
      if (locked.current) return Promise.reject(new Error('Aguarde a operação em andamento.'))
      const purchased = !item.purchased

      // Same rule as the server: marking fills the planned quantity, unmarking clears it.
      setLists((current) => current.map((list) => list.id !== listId ? list : {
        ...list,
        items: list.items.map((entry) => entry.id !== id ? entry : {
          ...entry, purchased, purchasedQuantity: purchased ? entry.quantity : 0,
        }),
      }))
      setError('')
      pendingToggles.current += 1
      const request = toggleQueue.current.catch(() => {}).then(async () => {
        try {
          const { list } = await listsApi.updateItem(listId, id, { purchased })

          // Earlier answers would undo later taps still on screen: keep the last.
          if (pendingToggles.current === 1) accept(list)
        } catch (e) {
          if (active.current) {
            setError(e instanceof Error ? e.message : 'Não foi possível salvar os dados.')
            // Restore the server state, since the screen showed an unsaved change.
            const restored = await listsApi.get(listId).catch(() => null)

            if (restored && active.current)
              setLists((current) => current.map((entry) => (entry.id === listId ? restored.list : entry)))
          }

          throw e
        } finally {
          pendingToggles.current -= 1
        }
      })

      toggleQueue.current = request.catch(() => {})

      return request
    },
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
  }
}
