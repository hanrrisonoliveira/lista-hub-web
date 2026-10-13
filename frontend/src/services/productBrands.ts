export function swapProductBrand<T extends { brand?: string; alternativeBrand?: string }>(
  item: T,
): T {
  if (!item.alternativeBrand?.trim()) return item

  return { ...item, brand: item.alternativeBrand, alternativeBrand: item.brand }
}
