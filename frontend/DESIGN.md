# Identidade visual do ListaHub

Direção visual: **Azul refinado**. É uma evolução da identidade original: o azul
e o âmbar da marca continuam, mas com menos caixas, tipografia própria e
navegação pensada para o uso no celular, dentro do mercado.

O frontend usa React, Tailwind CSS e os ícones SVG do componente `Icon`.
Os tokens estão centralizados em `src/styles/global.css`.

## Cores

Nos componentes, prefira os tokens semânticos aos degraus da paleta
(`brand-*`), que ficam para estados suaves e casos pontuais.

| Papel | Token | Cor | Uso |
| --- | --- | --- | --- |
| Ação principal | `primary` / `primary-hover` | `#2449AD` / `#203D88` | Botões, seleção e links (8:1 com texto branco) |
| Ação suave | `primary-soft` | `#E4EDFF` | Fundos de seleção e destaques leves |
| Texto sobre ação | `on-primary` | `#FFFFFF` | Texto e ícones em `primary` |
| Fundo | `canvas` | `#F5F7FB` | Área de trabalho |
| Superfície | `surface` | `#FFFFFF` | Cartões, campos e painéis |
| Texto principal | `ink` | `#152238` | Conteúdo e títulos |
| Texto secundário | `muted` | `#4A5670` | Legendas e descrições |
| Divisória | `line` | `#E2E8F2` | Bordas de cartões e separadores |
| Sucesso | `success` / `success-ink` | `#16A34A` / `#166534` | Confirmações; texto usa `success-ink` |
| Perigo | `danger` | `#B91C1C` | Ações destrutivas |
| Destaque | `accent` | `#F5B544` | Selos e ações de destaque, sempre com texto escuro |
| Marinho | `navigation` | `#152238` | Reservado ao resumo do carrinho |

Use `accent-soft` com `accent-ink` para orientações. Nunca use âmbar com texto
branco. Mensagens de estado não dependem só da cor: também têm texto ou ícone.
Bordas de campos usam `slate-300` para manter contraste mínimo de 3:1.

## Tipografia

- Títulos (`h1`–`h3`): **Plus Jakarta Sans** (`font-display`).
- Texto e interface: **Inter** (`font-sans`), com 16 px como base no celular.
- Preços, totais e contadores usam `tabular-nums`, para não mudar de largura.
- As fontes são pacotes `@fontsource-variable` empacotados pelo Vite. Não use
  CDN de fontes: o app precisa manter a tipografia offline.

## Layout e interação

- Conteúdo primeiro: separe seções por espaço e tipografia; use cartões só
  para o que é clicável ou agrupa dados.
- Raios: 8 px (pequenos), 12 px (botões e campos), 16 px (cartões).
  Espaçamento em múltiplos de 4.
- No celular, a navegação principal fica no rodapé, com até 5 itens; no
  desktop, permanece a lateral.
- Use `primary-button`, `secondary-button`, `danger-button`, `icon-button`,
  `field`, `surface-panel` e `page-heading` para manter consistência.
- Preserve foco visível nos controles, navegação por teclado e alvos de pelo
  menos 44 pixels. O conteúdo principal recebe foco de navegação sem contorno.
- Animações respeitam `prefers-reduced-motion`. Não acrescente bibliotecas de
  ícones apenas para modificar a aparência.

## Páginas públicas

A página inicial (`/`), o login e a Privacidade seguem a mesma direção: fundo
`canvas`, títulos em Plus Jakarta Sans e o marinho em blocos de destaque. Textos
de marketing só afirmam o que o app faz hoje. Ao mudar a identidade, gere de
novo `public/og-image.png` em 1200×630.

Referência visual: canvas "Lista Hub — direções visuais", direção B.
