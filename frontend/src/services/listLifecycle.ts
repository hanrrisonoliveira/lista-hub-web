import type { ShoppingList } from '../types/shopping'

export type ListAction = 'complete' | 'archive' | 'restore' | 'reopen'
export type ListStatus = 'active' | 'completed' | 'archived'

export function listStatus(list: ShoppingList): ListStatus {
  return list.archivedAt ? 'archived' : list.completedAt ? 'completed' : 'active'
}

export const listStatusLabel: Record<ListStatus, string> = {
  active: 'Em andamento',
  completed: 'Finalizada',
  archived: 'Arquivada',
}
