import { CatalogManager, type CatalogActions } from '../components/CatalogManager'
import { defaultCategory, normalizeCategory } from '../services/categoryNames'

interface ListCategoriesScreenProps extends CatalogActions {
  categories: string[]
}

export function ListCategoriesScreen({ categories, ...actions }: ListCategoriesScreenProps) {
  return (
    <CatalogManager
      {...actions}
      entries={categories}
      title="Categorias de listas"
      singular="categoria"
      description="Organize suas listas por finalidade, como Mercado, Escola ou Casa. As categorias de produtos são gerenciadas separadamente."
      placeholder="Ex.: Mercado ou Escola"
      normalize={normalizeCategory}
      fixedEntry={defaultCategory}
      removalDescription="As listas em andamento passarão para “Sem categoria”. Listas finalizadas e arquivadas manterão a categoria do histórico."
      renamedMessage="Categoria atualizada nas listas em andamento. O histórico foi preservado."
    />
  )
}
