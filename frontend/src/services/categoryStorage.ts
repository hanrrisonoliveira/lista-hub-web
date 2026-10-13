export const defaultCategory = 'Sem categoria'

export const predefinedCategories = [
  defaultCategory,
  'Hortifruti',
  'Carnes e peixes',
  'Laticínios',
  'Padaria',
  'Mercearia',
  'Bebidas',
  'Congelados',
  'Limpeza',
  'Higiene pessoal',
  'Pets',
  'Outros',
]

const storageKey = 'listahub.categories.v1'

export function normalizeCategory(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

export function mergeCategories(names: string[]): string[] {
  const categories: string[] = []
  const seen = new Set<string>()

  for (const name of names) {
    const category = normalizeCategory(name)
    const key = category.toLocaleLowerCase('pt-BR')

    if (!category || category.length > 80 || seen.has(key)) continue
    seen.add(key)
    categories.push(category)
  }

  return categories
}

export function loadCategories(): string[] {
  try {
    const stored = localStorage.getItem(storageKey)

    if (stored === null) return [...predefinedCategories]
    const value: unknown = JSON.parse(stored)

    if (!Array.isArray(value)) return [...predefinedCategories]
    const custom = value.filter((name): name is string => typeof name === 'string')

    return mergeCategories([defaultCategory, ...custom])
  } catch {
    return [...predefinedCategories]
  }
}

export function renameCategory(categories: string[], current: string, name: string): string[] {
  const next = normalizeCategory(name)

  if (current === defaultCategory) throw new Error('A categoria Sem categoria é fixa.')
  if (!next || next.length > 80) throw new Error('Informe um nome de até 80 caracteres.')

  if (
    categories.some(
      (category) =>
        category !== current &&
        category.toLocaleLowerCase('pt-BR') === next.toLocaleLowerCase('pt-BR'),
    )
  ) {
    throw new Error('Já existe uma categoria com esse nome.')
  }

  return categories.map((category) => (category === current ? next : category))
}

export function replaceItemCategory<T extends { category: string }>(
  items: T[],
  current: string,
  next: string,
): T[] {
  return items.map((item) => (item.category === current ? { ...item, category: next } : item))
}

export function saveCategories(categories: string[]): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(mergeCategories(categories)))

    return true
  } catch {
    return false
  }
}

export function groupItemsByCategory<T extends { category: string }>(items: T[]) {
  const groups = new Map<string, T[]>()

  for (const item of items) {
    const category = normalizeCategory(item.category) || defaultCategory
    const group = groups.get(category) ?? []

    group.push(item)
    groups.set(category, group)
  }

  return Array.from(groups, ([category, products]) => ({ category, items: products })).sort(
    (a, b) => a.category.localeCompare(b.category, 'pt-BR'),
  )
}
