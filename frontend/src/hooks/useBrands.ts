import { useEffect, useState } from 'react'
import { loadBrands, mergeBrands, saveBrands } from '../services/brandStorage'

export function useBrands(initialBrands: string[] = []) {
  const [brands, setBrands] = useState(() => mergeBrands([...loadBrands(), ...initialBrands]))
  const [saved, setSaved] = useState(true)

  useEffect(() => {
    setSaved(saveBrands(brands))
  }, [brands])

  function registerBrands(names: (string | undefined)[]) {
    setBrands((current) =>
      mergeBrands([...current, ...names.filter((name): name is string => Boolean(name))]),
    )
  }

  return { brands, saved, registerBrands, updateBrands: setBrands }
}
