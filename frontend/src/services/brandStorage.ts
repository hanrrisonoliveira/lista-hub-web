const storageKey = 'listahub.brands.v1'

export function normalizeBrand(name: string) {
  return name.trim().replace(/\s+/g, ' ')
}

export function mergeBrands(names: string[]): string[] {
  const brands: string[] = []

  for (const name of names) {
    const brand = normalizeBrand(name)

    if (
      brand &&
      brand.length <= 80 &&
      !brands.some(
        (existing) => existing.toLocaleLowerCase('pt-BR') === brand.toLocaleLowerCase('pt-BR'),
      )
    )
      brands.push(brand)
  }

  return brands.sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

export function loadBrands(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')

    return Array.isArray(value)
      ? mergeBrands(value.filter((name): name is string => typeof name === 'string'))
      : []
  } catch {
    return []
  }
}

export function saveBrands(brands: string[]): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(mergeBrands(brands)))

    return true
  } catch {
    return false
  }
}

export function renameBrand(brands: string[], current: string, name: string): string[] {
  const next = normalizeBrand(name)

  if (!next || next.length > 80) throw new Error('Informe um nome de até 80 caracteres.')
  if (
    brands.some(
      (brand) =>
        brand !== current && brand.toLocaleLowerCase('pt-BR') === next.toLocaleLowerCase('pt-BR'),
    )
  )
    throw new Error('Já existe uma marca com esse nome.')

  return mergeBrands(brands.map((brand) => (brand === current ? next : brand)))
}

export function replaceItemBrand<T extends { brand?: string; alternativeBrand?: string }>(
  items: T[],
  current: string,
  next?: string,
): T[] {
  const matches = (brand?: string) =>
    brand !== undefined &&
    normalizeBrand(brand).toLocaleLowerCase('pt-BR') ===
      normalizeBrand(current).toLocaleLowerCase('pt-BR')

  return items.map((item) => ({
    ...item,
    brand: matches(item.brand) ? next : item.brand,
    alternativeBrand: matches(item.alternativeBrand) ? next : item.alternativeBrand,
  }))
}

export function resolveProductBrands(data: FormData, brands: string[]) {
  const resolve = (field: string) => {
    const name = normalizeBrand(String(data.get(`new-${field}`) ?? data.get(field) ?? ''))

    if (!name) return undefined
    if (name.length > 80) throw new Error('Informe uma marca de até 80 caracteres.')

    return (
      brands.find(
        (brand) => brand.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'),
      ) ?? name
    )
  }
  const brand = resolve('brand')
  const alternativeBrand = resolve('alternativeBrand')

  if (
    brand &&
    alternativeBrand &&
    brand.toLocaleLowerCase('pt-BR') === alternativeBrand.toLocaleLowerCase('pt-BR')
  )
    throw new Error('Escolha uma marca alternativa diferente da preferida.')

  return { brand, alternativeBrand }
}
