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
