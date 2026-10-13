import type { MonthlyTemplate } from '../types/shopping'

const storageKey = 'listahub.monthly-template.v1'

export function loadMonthlyTemplate(): MonthlyTemplate {
  const fallback: MonthlyTemplate = { name: 'Produtos do mês', items: [] }
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (!value || typeof value !== 'object' || !('name' in value) || !('items' in value))
      return fallback
    if (typeof value.name !== 'string' || !value.name.trim() || !Array.isArray(value.items))
      return fallback
    const valid = value.items.every((item: unknown) => {
      if (!item || typeof item !== 'object') return false
      return (
        'id' in item &&
        typeof item.id === 'string' &&
        'name' in item &&
        typeof item.name === 'string' &&
        Boolean(item.name.trim()) &&
        (!('brand' in item) || (typeof item.brand === 'string' && item.brand.length <= 80)) &&
        (!('alternativeBrand' in item) ||
          (typeof item.alternativeBrand === 'string' && item.alternativeBrand.length <= 80)) &&
        (!('category' in item) ||
          (typeof item.category === 'string' &&
            Boolean(item.category.trim()) &&
            item.category.trim().length <= 80)) &&
        'quantity' in item &&
        typeof item.quantity === 'number' &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        'price' in item &&
        typeof item.price === 'number' &&
        Number.isFinite(item.price) &&
        item.price >= 0
      )
    })
    return valid
      ? {
          name: value.name,
          items: value.items.map((item) => ({
            ...item,
            ...('brand' in item ? { brand: item.brand.trim() } : {}),
            ...('alternativeBrand' in item
              ? { alternativeBrand: item.alternativeBrand.trim() }
              : {}),
            category:
              typeof item.category === 'string'
                ? item.category.trim().replace(/\s+/g, ' ')
                : 'Sem categoria',
          })),
        }
      : fallback
  } catch {
    return fallback
  }
}

export function saveMonthlyTemplate(template: MonthlyTemplate): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(template))
    return true
  } catch {
    return false
  }
}
