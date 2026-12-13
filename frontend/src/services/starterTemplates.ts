import type { NewTemplate } from '../types/shopping'

const group = (category: string, names: string[]) =>
  names.map((name) => ({ name, category, quantity: 1, price: 0 }))

/** Modelos prontos: viram um modelo comum da conta, que a pessoa pode editar. */
export const starterTemplates: (NewTemplate & { description: string })[] = [
  {
    name: 'Viagem',
    type: 'CHECKLIST',
    description: 'Documentos, mala e a casa antes de sair.',
    items: [
      ...group('Documentos', ['Documento com foto', 'Passagens', 'Reserva da hospedagem', 'Cartões e dinheiro']),
      ...group('Mala', ['Roupas', 'Calçados', 'Itens de higiene', 'Remédios de uso contínuo', 'Carregador do celular']),
      ...group('Antes de sair', ['Fechar janelas', 'Tirar o lixo', 'Desligar aparelhos da tomada']),
    ],
  },
  {
    name: 'Festa',
    type: 'CHECKLIST',
    description: 'Do convite à limpeza no dia seguinte.',
    items: [
      ...group('Planejamento', ['Definir data e local', 'Fazer a lista de convidados', 'Enviar convites', 'Confirmar presenças']),
      ...group('Comida e bebida', ['Encomendar o bolo', 'Definir o cardápio', 'Comprar bebidas e gelo']),
      ...group('No dia', ['Montar a decoração', 'Preparar a música', 'Separar copos, pratos e talheres']),
      ...group('Depois', ['Devolver itens emprestados', 'Limpar o local']),
    ],
  },
  {
    name: 'Mudança',
    type: 'CHECKLIST',
    description: 'O que resolver antes, no dia e na casa nova.',
    items: [
      ...group('Antes da mudança', ['Contratar o transporte', 'Separar o que será doado', 'Juntar caixas e fita', 'Transferir água, luz e internet', 'Atualizar o endereço']),
      ...group('Caixas', ['Identificar as caixas por cômodo', 'Embalar itens frágeis', 'Separar uma mala para os primeiros dias']),
      ...group('No dia', ['Conferir todos os cômodos', 'Fotografar o imóvel vazio', 'Entregar as chaves']),
      ...group('Casa nova', ['Testar tomadas e torneiras', 'Montar as camas', 'Limpar antes de guardar']),
    ],
  },
]
