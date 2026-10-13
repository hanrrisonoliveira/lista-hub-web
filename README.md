# ListaHub

Frontend React e API Node.js + TypeScript + Fastify + Prisma 7 + PostgreSQL.

O backend fixa versões corrigidas de `deepmerge-ts` e `mysql2` por overrides
transitivos da ferramenta Prisma. Ao atualizar o Prisma, revise esses overrides.

## Ambiente de desenvolvimento com Docker

Instale e inicie o Docker Desktop (containers Linux). Na raiz do projeto:

```sh
docker compose up --build -d
```

Não é necessário criar `.env` para esse fluxo. O Compose configura as variáveis,
aguarda o PostgreSQL, aplica as migrations e inicia os serviços.

- Frontend: http://localhost:5173
- API: http://localhost:3000
- Saúde da API/banco: http://localhost:3000/health/ready
- PostgreSQL: `localhost:5433`, banco/usuário `listahub`, senha `listahub_dev`.

Para mudar a porta externa do banco, defina `POSTGRES_PORT` no ambiente ou em
um `.env` na raiz. A comunicação entre containers continua usando a porta 5432.

Use `http://localhost:5173` ou `http://127.0.0.1:5173` no navegador.
Em desenvolvimento, aliases de loopback são permitidos somente na mesma porta
e protocolo de `WEB_ORIGIN`. Em produção, somente a origem configurada é aceita.
O Vite usa a porta 5173 e falha se ela estiver ocupada, em vez de trocar de porta.
Os dados do banco persistem em um volume. Código em `backend/src` e `frontend/src`
é montado nos containers para recarga automática. O frontend usa polling para
detectar mudanças também no Docker Desktop. Ao mudar dependências, reconstrua as imagens.

```sh
docker compose logs -f backend
docker compose down
docker compose exec backend npm run typecheck
docker compose exec backend npm test
docker compose exec backend npm run test:integration
```

`docker compose down` preserva os dados. Adicionar `-v` apaga o banco local.
As credenciais do Compose são exclusivas de desenvolvimento e as portas são
publicadas somente em `127.0.0.1`. Este Compose não é uma configuração de produção.

Para criar migrations após mudar `backend/prisma/schema.prisma`:

```sh
docker compose exec backend npm run db:migrate -- --name nome_da_alteracao
docker compose restart backend
```

## Backend sem Docker

Use Node.js 24.11+ e um PostgreSQL disponível (ou `docker compose up -d db`).
Dentro de `backend`, copie `.env.example` para `.env` e execute:

```sh
npm ci
npm run db:generate
npm run db:deploy
npm run dev
```

No PowerShell, use `npm.cmd` se a política de execução bloquear `npm.ps1`.
Dentro de `frontend`, execute `npm ci` e `npm run dev`.

## Documentação Swagger

Com o backend iniciado, acesse http://localhost:3000/docs/ para consultar e
testar os endpoints de autenticação, listas, produtos e saúde da API.
A especificação OpenAPI 3 está disponível em `/docs/json` e `/docs/yaml`.

Use **Try it out** no cadastro ou login primeiro. O navegador recebe o cookie
HttpOnly `listahub_session` e o envia automaticamente nas rotas protegidas;
não é necessário copiar tokens para o botão Authorize. O Swagger envia
`X-Requested-With: Listahub` automaticamente nas escritas. Os schemas mostram
campos obrigatórios, limites de entrada, respostas e erros HTTP.

Em desenvolvimento, as origens locais da API na porta `PORT` são permitidas
para testar pelo Swagger. Em produção, sirva a documentação na origem
configurada em `WEB_ORIGIN` para que as escritas sejam aceitas.
Após instalar essas dependências, reconstrua a imagem do backend se usar Docker.

## Autenticação

| Método | Rota                 | Comportamento                               |
| ------ | -------------------- | ------------------------------------------- |
| POST   | `/api/auth/register` | Cadastra e inicia sessão (201)              |
| POST   | `/api/auth/login`    | Inicia sessão (200)                         |
| GET    | `/api/auth/me`       | Retorna usuário da sessão ou 401            |
| POST   | `/api/auth/logout`   | Revoga a sessão atual e remove cookie (204) |

Cadastro recebe `{ "name": "Maria", "email": "maria@example.com", "password": "minha senha longa" }`.
Login recebe `{ "email": "maria@example.com", "password": "minha senha longa" }`.
Senha: 10 a 128 caracteres; nome: 1 a 80 caracteres; email: até 254 caracteres.
Emails são normalizados para minúsculas; senhas não são aparadas ou normalizadas.
Cadastro, login e consulta retornam `{ "user": { "id", "name", "email", "createdAt" } }`.
Erros retornam `{ "error": { "code", "message" } }`.

No navegador, use a URL relativa `/api` pelo proxy do Vite. Toda requisição de
escrita exige `X-Requested-With: Listahub`, incluindo cadastro, login e logout:

```js
const response = await fetch("/api/auth/login", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-Requested-With": "Listahub",
  },
  body: JSON.stringify({
    email: "maria@example.com",
    password: "minha senha longa",
  }),
});
```

Senhas usam scrypt com salt aleatório. O cookie é `HttpOnly`, `SameSite=Lax`
e `Secure` em produção. O banco guarda apenas o hash SHA-256 do token aleatório
de sessão. Sessões duram 7 dias por padrão, sem renovação automática; logout
revoga apenas a sessão atual. Sessões expiradas de um usuário são removidas no
próximo login. A API valida origem e header nas escritas e limita tentativas por IP.
Em produção, frontend e API devem ser servidos na mesma origem ou em subdomínios
do mesmo site, com HTTPS e `WEB_ORIGIN` correspondente. Clientes nativos podem
usar o cookie retornado, enviando o mesmo header nas escritas.

## Listas de compras

Todas as rotas abaixo exigem a sessão do usuário. As escritas exigem também
`X-Requested-With: Listahub`, como na autenticação. Uma lista ou item que não
pertence à conta retorna 404.

| Método | Rota | Ação |
| --- | --- | --- |
| GET | `/api/lists` | Listas da conta com seus itens: `{ lists: [...] }` |
| POST | `/api/lists` | Criar lista: `{ name, budget?, items? }` (201) |
| GET | `/api/lists/:id` | Consultar lista |
| PATCH | `/api/lists/:id` | Alterar nome e/ou orçamento |
| DELETE | `/api/lists/:id` | Excluir lista e seus itens (204) |
| POST | `/api/lists/:id/items` | Adicionar produto (201) |
| PATCH | `/api/lists/:id/items/:itemId` | Editar produto ou status de comprado |
| DELETE | `/api/lists/:id/items/:itemId` | Excluir produto (204) |

Criação de produto recebe `{ name, quantity, price, category?, brand?,
alternativeBrand?, purchased? }`. Quantidade é inteira entre 1 e 999;
preço e orçamento são não negativos, com até duas casas decimais.
Nomes têm até 80 caracteres. Marcas podem receber `null` para remover o vínculo.
Respostas de criação/edição retornam `{ list: { id, name, budget, items } }`;
preços e orçamento são números na API e `Decimal(12,2)` no PostgreSQL.
Criar uma lista com itens (até 500) salva tudo em uma única operação atômica.

## Escopo desta entrega

O frontend oferece autenticação e listas de compras persistidas por usuário,
incluindo edição de listas e produtos, orçamento, status de compra e exclusão.
As listas são restauradas ao abrir a conta e descartadas da tela no logout.
O modelo mensal pode gerar uma nova lista persistida com produtos pendentes.

Categorias, marcas e modelo mensal são persistidos no PostgreSQL por usuário e
restaurados ao abrir a conta, inclusive em outro navegador. Renomear ou excluir
uma categoria/marca atualiza os produtos nas listas e no modelo mensal em uma
única transação. A categoria “Sem categoria” é fixa; excluir outra categoria move
seus produtos para ela. Excluir uma marca remove a marca preferida/alternativa
dos produtos vinculados, sem excluir os produtos. Nomes são normalizados e não
se repetem por conta, desconsiderando maiúsculas/minúsculas.

Produtos novos registram suas categorias e marcas automaticamente. A migration
`20261013000300_planning` cria os cadastros para contas existentes a partir das
listas persistidas e adiciona as categorias iniciais. Os antigos dados exclusivos
do `localStorage` não são importados automaticamente, pois não identificam a conta
proprietária; precisam ser cadastrados novamente na conta correta.

Todas as rotas abaixo exigem sessão; escritas exigem `X-Requested-With: Listahub`.
O parâmetro `:name` é o nome atual com codificação URL (`encodeURIComponent`).

| Método | Rota | Ação |
| --- | --- | --- |
| GET | `/api/categories` | Consultar categorias: `{ categories: string[] }` |
| POST | `/api/categories` | Cadastrar categoria com `{ name }` (201; idempotente) |
| PATCH | `/api/categories/:name` | Renomear com `{ name }` e atualizar produtos |
| DELETE | `/api/categories/:name` | Excluir e atualizar produtos |
| GET | `/api/brands` | Consultar marcas: `{ brands: string[] }` |
| POST | `/api/brands` | Cadastrar marca com `{ name }` (201; idempotente) |
| PATCH | `/api/brands/:name` | Renomear com `{ name }` e atualizar produtos |
| DELETE | `/api/brands/:name` | Excluir e remover dos produtos |
| GET | `/api/monthly-template` | Consultar `{ template: { name, items } }` |
| PUT | `/api/monthly-template` | Substituir modelo com `{ name, items }` |

Escritas nos cadastros retornam o cadastro atualizado. O modelo mensal aceita
até 500 produtos, com os mesmos limites de nome, quantidade e preço das listas;
produtos não têm `purchased` e podem enviar `id` UUID para preservar sua identidade.
Salvar o modelo é atômico e retorna `{ template }`. A geração de uma lista usa o
modelo carregado da conta e cria os produtos como pendentes pela rota de listas.

Recuperação de senha,
verificação de email e compartilhamento também ficam para entregas posteriores.

## Verificação

Backend e frontend usam ESLint com regras de TypeScript e ESLint Stylistic
para indentação de 2 espaços, aspas e ponto e vírgula conforme o padrão de
cada pasta. No frontend, também são verificadas as regras de Hooks do React.
Execute dentro de cada pasta:

```sh
npm run lint
npm run lint:fix
```

`lint:fix` corrige automaticamente os problemas que suportam correção.
O ESLint verifica JavaScript e TypeScript; Markdown, JSON e CSS não são
formatados por esses comandos. A configuração `.editorconfig` permanece.
O frontend usa TypeScript 5.9 para compatibilidade com `typescript-eslint`.
Ao usar Docker, reconstrua as imagens após atualizar as dependências.

`npm test` no backend verifica hashing, origens e Swagger. `npm run test:integration` exige o banco
com migrations aplicadas e testa autenticação, listas, itens, categorias, marcas,
modelo mensal, validação, isolamento entre contas e persistência real com Fastify inject.
Execute apenas em banco de desenvolvimento/teste. Os registros criados têm email
único e são removidos ao final. `npm run build` verifica e compila o backend.
