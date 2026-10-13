# Identidade visual do ListaHub

O frontend usa React, Tailwind CSS e os ícones SVG do componente `Icon`.
As cores estão centralizadas em `src/styles/global.css`.

| Papel | Token | Cor | Uso |
| --- | --- | --- | --- |
| Ação principal | `brand-700` | `#2449AD` | Botões, seleção da navegação e links |
| Navegação | `navigation` | `#152238` | Menu lateral e painel do modelo mensal |
| Destaque | `accent` | `#F5B544` | Detalhes e ação do modelo mensal, com texto escuro |
| Fundo | `canvas` | `#F4F6FA` | Área de trabalho |
| Texto principal | `ink` | `#18243B` | Conteúdo e títulos |

Use as variações claras de `brand` para estados suaves e `accent-soft` com
`accent-ink` para orientações. Vermelho identifica ações destrutivas; mensagens
de estado também devem conter texto. Evite usar âmbar com texto branco.

## Layout e interação

- A dashboard apresenta todas as listas em uma grade que se adapta à tela.
- Resumos, cabeçalhos e formulários usam superfícies brancas com bordas suaves.
- No celular, as ações dos produtos quebram para uma linha própria.
- Use `primary-button`, `secondary-button`, `danger-button`, `icon-button`,
  `field`, `surface-panel` e `page-heading` para manter consistência.
- Preserve foco visível nos controles, navegação por teclado e alvos de pelo
  menos 44 pixels. O conteúdo principal recebe foco de navegação sem contorno.
- Animações respeitam `prefers-reduced-motion`. Não acrescente fontes externas
  ou bibliotecas de ícones apenas para modificar a aparência.
