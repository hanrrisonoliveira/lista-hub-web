import { CatalogManager } from '../components/CatalogManager'
import { CategoryOrderPanel } from '../components/categories/CategoryOrderPanel'
import type { CatalogActions } from '../components/CatalogManager'
import { defaultCategory, normalizeCategory } from '../services/categoryNames'

interface CategoriesScreenProps extends CatalogActions {
  categories: string[]
  onSaveOrder: (names: string[]) => Promise<void>
}

export function CategoriesScreen({ categories, onSaveOrder, ...actions }: CategoriesScreenProps) {
  return (
    <>
      <CatalogManager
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
      <CategoryOrderPanel categories={categories} saved={actions.saved} onSave={onSaveOrder} />
    </>
  )
}
