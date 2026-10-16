import { CatalogScreen } from '../components/CatalogScreen'
import type { CatalogActions } from '../components/CatalogScreen'
import { normalizeBrand } from '../services/brandStorage'

interface BrandsScreenProps extends CatalogActions {
  brands: string[]
}

export function BrandsScreen({ brands, ...actions }: BrandsScreenProps) {
  return (
    <CatalogScreen
      {...actions}
      entries={brands}
      title="Marcas de produtos"
      singular="marca"
      description="Gerencie as marcas preferidas e alternativas dos produtos. Escolher uma marca continua opcional."
      placeholder="Ex.: Marca de sua preferência"
      normalize={normalizeBrand}
      removalDescription="A marca será removida dos campos de preferência e alternativa. Os produtos serão preservados."
      renamedMessage="Marca atualizada nos produtos vinculados."
    />
  )
}
