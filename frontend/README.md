# Lista Hub

Aplicativo de lista de compras em React, TypeScript, Vite e Tailwind CSS.

## Tela inicial

A dashboard abre sem uma lista selecionada. Ela apresenta indicadores agregados
de todas as compras, cartões para abrir cada lista e um atalho para o modelo
mensal. O menu **Dashboard** e o botão **Voltar à dashboard** retornam ao resumo
geral e limpam a seleção. Os produtos e o orçamento individual aparecem apenas
ao abrir uma lista.

Layout responsivo com seleção de listas, resumo de produtos, busca, filtros,
progresso da compra e orçamento. As ações de criar lista, adicionar produto,
marcar como comprado e definir orçamento funcionam em memória. Recarregar
a página descarta esses dados; ainda não há integração com o backend.

O menu **Lista padrão mensal** permite definir um modelo de produtos recorrentes,
editar quantidades e preços e remover produtos. O modelo é salvo no navegador
com `localStorage`. Se o armazenamento estiver indisponível, a tela informa que
os dados estarão disponíveis apenas na sessão. O modelo não sincroniza entre
dispositivos.

A ação **Criar compra a partir do modelo** gera uma lista independente, com todos
os produtos pendentes. As compras geradas continuam temporárias em memória;
alterar uma compra não altera o modelo mensal.

Os controles possuem rótulos acessíveis e foco visível. Há um link para pular
ao conteúdo, avisos para leitores de tela e diálogos nativos com fechamento
por Escape e contenção de foco. Os estados também são indicados por texto.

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
os componentes e APIs do React Native. A estrutura atual não inclui roteamento,
autenticação ou persistência de compras no backend. O armazenamento do modelo
mensal está isolado em `services/monthlyTemplateStorage.ts` e deve ser adaptado
ao armazenamento da plataforma nativa. A geração de identificadores usa
`crypto.randomUUID()` e também deve ser adaptada caso a plataforma alvo não
ofereça essa API.
