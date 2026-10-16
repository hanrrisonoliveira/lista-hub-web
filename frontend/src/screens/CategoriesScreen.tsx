import { CatalogScreen } from '../components/CatalogScreen'
import type { CatalogActions } from '../components/CatalogScreen'
import { defaultCategory, normalizeCategory } from '../services/categoryStorage'

interface CategoriesScreenProps extends CatalogActions {
  categories: string[]
}

export function CategoriesScreen({ categories, ...actions }: CategoriesScreenProps) {
  return (
    <CatalogScreen
      {...actions}
      entries={categories}
      title="Categorias de produtos"
      singular="categoria"
      description="Crie e edite as categorias dos produtos das listas de compras e do modelo mensal."
      placeholder="Ex.: Produtos para o bebê"
      normalize={normalizeCategory}
      fixedEntry={defaultCategory}
      removalDescription="Os produtos vinculados passarão para “Sem categoria”."
      renamedMessage="Categoria atualizada. Os produtos vinculados também foram atualizados."
    />
  )
}
