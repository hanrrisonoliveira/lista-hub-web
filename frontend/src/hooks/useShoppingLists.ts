import { useEffect, useRef, useState } from 'react'
import { listsApi } from '../services/lists'
import { swapProductBrand } from '../services/productBrands'
import type { MonthlyTemplate, ShoppingItem, ShoppingList } from '../types/shopping'

export function useShoppingLists(onItemsSaved?: (items: ShoppingItem[]) => void) {
  const [lists, setLists] = useState<ShoppingList[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const active = useRef(true)
  const locked = useRef(false)
  const selectedList = lists.find((list) => list.id === selectedId) ?? null

  useEffect(() => {
    active.current = true
    let current = true

    setLoading(true)
    setError('')
    listsApi
      .all()
      .then(({ lists }) => {
        if (current) setLists(lists)
      })
      .catch((e: unknown) => {
        if (current)
          setError(e instanceof Error ? e.message : 'Não foi possível carregar suas listas.')
      })
      .finally(() => {
        if (current) setLoading(false)
      })

    return () => {
      current = false
      active.current = false
    }
  }, [retry])

  async function mutate(work: () => Promise<void>) {
    if (locked.current) throw new Error('Aguarde a operação em andamento.')
    locked.current = true
    setBusy(true)
    setError('')

    try {
      await work()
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
    }
  }

  const create = (name: string, items: Omit<ShoppingItem, 'id' | 'purchased' | 'purchasedQuantity'>[] = []) =>
    mutate(async () => {
      const { list } = await listsApi.create(name, items)

      if (active.current) {
        setLists((current) => [...current, list])
        setSelectedId(list.id)
        onItemsSaved?.(list.items)
      }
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
    setSelectedId,
    loading,
    busy,
    error,
    reload: () => setRetry((value) => value + 1),
    createList: (name: string) => create(name),
    createFromTemplate: (template: MonthlyTemplate, name: string) =>
      create(
        name,
        template.items.map(({ id: _id, ...item }) => item),
      ),
    addItem: (item: Omit<ShoppingItem, 'id' | 'purchased' | 'purchasedQuantity'>) =>
      mutate(async () => {
        if (!selectedList) throw new Error('Selecione uma lista.')
        accept((await listsApi.addItem(selectedList.id, item)).list)
      }),
    renameItem: (id: string, name: string) => updateItem(id, { name }),
    editItem: updateItem,
    renameList: (name: string) =>
      mutate(async () => {
        if (!selectedList) throw new Error('Selecione uma lista.')
        accept((await listsApi.update(selectedList.id, { name })).list)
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
          setSelectedId((current) => (current === id ? null : current))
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
