export const defaultCategory = 'Sem categoria'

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

/**
 * Agrupa os produtos por categoria. As categorias seguem `order` (a ordem do
 * mercado salva pela conta); as que não estão nela vêm depois, em ordem alfabética.
 */
export function groupItemsByCategory<T extends { category: string }>(items: T[], order: string[] = []) {
  const rank = new Map(order.map((name, index) => [normalizeCategory(name).toLocaleLowerCase('pt-BR'), index]))
  const position = (category: string) => rank.get(category.toLocaleLowerCase('pt-BR')) ?? Number.POSITIVE_INFINITY

  const groups = new Map<string, T[]>()

  for (const item of items) {
    const category = normalizeCategory(item.category) || defaultCategory
    const group = groups.get(category) ?? []

    group.push(item)
    groups.set(category, group)
  }

  return Array.from(groups, ([category, products]) => ({ category, items: products })).sort(
    (a, b) => position(a.category) - position(b.category) || a.category.localeCompare(b.category, 'pt-BR'),
  )
}
