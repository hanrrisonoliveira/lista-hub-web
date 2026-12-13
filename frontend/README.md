# Lista Hub

Aplicativo de lista de compras em React, TypeScript, Vite e Tailwind CSS.

## Tela inicial

A dashboard abre sem uma lista selecionada. Ela apresenta indicadores agregados
de todas as compras, cartões para abrir cada lista e um atalho para os
modelos. O menu **Dashboard** e o botão **Voltar à dashboard** retornam ao resumo
geral e limpam a seleção. Os produtos e o orçamento individual aparecem apenas
ao abrir uma lista.

Layout responsivo com seleção de listas, resumo de produtos, busca, filtros,
progresso da compra e orçamento. Listas, produtos e orçamento são salvos pela
API do backend. Marcar um produto como comprado atualiza a tela na hora e envia
as alterações em ordem; se o servidor recusar, a lista volta ao estado salvo.
Listas finalizadas e arquivadas chegam só com totais e carregam os produtos ao
serem abertas.

Cada lista tem um tipo escolhido ao criá-la e que não muda depois: **Mercado**,
**Compras** ou **Checklist**. Checklists têm só o nome do item e a marcação de
feito, sem quantidade, preço, marca ou orçamento. As categorias de produtos e as
sugestões são separadas por tipo.

O menu **Modelos** (`/modelos` e `/modelos/:templateId`; `/modelo-mensal`
redireciona para `/modelos`) permite manter vários modelos de produtos
recorrentes, de qualquer tipo, editar quantidades e preços e remover produtos.
Os modelos, as categorias e as marcas são salvos na conta pela API e sincronizam entre dispositivos. Cópias
antigas desses dados no `localStorage` são apagadas ao abrir o app.

A ação **Criar compra a partir do modelo** gera uma lista independente do mesmo
tipo do modelo, com todos os produtos pendentes. Alterar uma compra não altera o modelo.

Os controles possuem rótulos acessíveis e foco visível. Há um link para pular
ao conteúdo, avisos para leitores de tela e diálogos nativos com fechamento
por Escape e contenção de foco. Os estados também são indicados por texto.

## Páginas públicas

Visitantes sem sessão veem a página inicial em `/`, com um resumo do produto e
os atalhos de cadastro e entrada; quem já está conectado vai direto para a visão
geral. A Política de Privacidade fica em `/privacidade`. Antes de publicar,
preencha os campos entre colchetes em `src/screens/PrivacyScreen.tsx`
(responsável e e-mail de contato).

As prévias de compartilhamento (Open Graph) usam `public/og-image.png`
(1200×630) e precisam de endereços absolutos. Na Vercel, o domínio de produção
é detectado no build; em outros ambientes, defina `SITE_URL`
(por exemplo `SITE_URL=https://seudominio.com.br npm run build`).

## Executar

Execute os comandos nesta pasta (`frontend/`). Requer Node.js 22.12+ ou 24 LTS e npm.

```sh
npm install
npm run dev
```

No PowerShell, caso a política de execução bloqueie `npm`, utilize `npm.cmd`.

```sh
npm run typecheck
npm run build
npm run preview
npm test
```

## Vercel Web Analytics

O componente `Analytics` em `src/main.tsx` registra visitantes e visualizações
de páginas. Antes do envio, parâmetros e fragmentos são removidos das URLs,
incluindo tokens de recuperação de senha. Não são enviados dados dos produtos
nem identificadores de usuários por eventos personalizados.

Habilite **Web Analytics** no painel do projeto na Vercel e publique um novo
deploy. Visite o site publicado e confira a coleta na aba **Analytics**.
Na aba Network do navegador, confira o carregamento do script de analytics e
o envio de visualizações; bloqueadores de conteúdo podem impedir a coleta.

Como as telas internas usam estado React na mesma URL, alternar entre dashboard,
listas e marcas não gera uma visualização separada para cada tela nesta integração.
Web Analytics mede tráfego; logs, erros e tempos das requisições da API continuam
no backend e no painel de execução da hospedagem.

## Estrutura

```text
src/
  assets/          # Imagens e outros recursos
  components/     # Componentes compartilhados entre telas
    home/         # Componentes exclusivos da HomeScreen
  hooks/          # Hooks de estado e lógica de negócio
  screens/        # Telas completas
  services/       # Comunicação externa e integrações
  styles/         # Estilos exclusivos da aplicação web
  types/          # Tipos compartilhados
  App.tsx         # Composição da aplicação
  main.tsx        # Inicialização no navegador
```

Componentes exclusivos de uma tela ficam em `components/<nome-da-tela>/`.
Componentes usados por duas ou mais telas ficam em `components/`.

## Futura migração para React Native

Mantenha a lógica de negócio em hooks e serviços e os tipos compartilhados em
`types/`. Evite dependências de DOM, `window` ou `localStorage` nesses arquivos;
integrações específicas da plataforma devem ficar isoladas nos serviços.

A migração poderá reaproveitar essa lógica e os tipos. As telas, os componentes
HTML, os estilos Tailwind e a inicialização web precisarão ser adaptados para
os componentes e APIs do React Native. O cache offline (`services/offlineData.ts`
e `public/sw.js`) é específico da web e precisa de um equivalente nativo. A
geração de identificadores usa
`crypto.randomUUID()` e também deve ser adaptada caso a plataforma alvo não
ofereça essa API.
