import { CatalogManager } from '../components/CatalogManager'
import type { CatalogActions } from '../components/CatalogManager'
import { normalizeBrand } from '../services/brandNames'

interface BrandsScreenProps extends CatalogActions {
  brands: string[]
}

export function BrandsScreen({ brands, ...actions }: BrandsScreenProps) {
  return (
    <CatalogManager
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
