import type { ListType } from '../types/shopping'

export interface ListTypeInfo {
  type: ListType
  label: string
  icon: 'basket' | 'wallet' | 'check'
  description: string
  /** Quantidade, preço, marca e orçamento. Checklists só marcam o que foi feito. */
  hasPrices: boolean
  hasAlternativeBrand: boolean
  /** Como a interface chama cada entrada da lista e o estado concluído. */
  item: string
  items: string
  done: string
  donePlural: string
  itemExample: string
  noteExample: string
  categoryExample: string
}

export const listTypes: ListTypeInfo[] = [
  {
    type: 'MARKET',
    label: 'Mercado',
    icon: 'basket',
    description: 'Preços, marcas, orçamento e a ordem dos corredores.',
    hasPrices: true,
    hasAlternativeBrand: true,
    item: 'produto',
    items: 'produtos',
    done: 'comprado',
    donePlural: 'comprados',
    itemExample: 'Ex.: Arroz',
    noteExample: 'Ex.: integral, 2 kg, sem lactose',
    categoryExample: 'Ex.: Produtos para o bebê',
  },
  {
    type: 'SHOPPING',
    label: 'Compras',
    icon: 'wallet',
    description: 'Farmácia, obra, presentes: com preço e orçamento.',
    hasPrices: true,
    hasAlternativeBrand: false,
    item: 'item',
    items: 'itens',
    done: 'comprado',
    donePlural: 'comprados',
    itemExample: 'Ex.: Tinta branca',
    noteExample: 'Ex.: 18 litros, fosca',
    categoryExample: 'Ex.: Material de obra',
  },
  {
    type: 'CHECKLIST',
    label: 'Checklist',
    icon: 'check',
    description: 'Viagem, mudança, tarefas: só marcar o que está feito.',
    hasPrices: false,
    hasAlternativeBrand: false,
    item: 'item',
    items: 'itens',
    done: 'feito',
    donePlural: 'feitos',
    itemExample: 'Ex.: Separar passaporte',
    noteExample: 'Ex.: conferir a validade',
    categoryExample: 'Ex.: Documentos',
  },
]

/** Cópias offline salvas antes dos tipos de lista não têm `type`: são listas de mercado. */
export function listTypeInfo(type?: ListType): ListTypeInfo {
  return listTypes.find((info) => info.type === type) ?? listTypes[0]
}

export function itemCountLabel(info: ListTypeInfo, count: number) {
  return `${count} ${count === 1 ? info.item : info.items}`
}
