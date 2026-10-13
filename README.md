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

## Escopo desta entrega

O frontend oferece login, cadastro e logout integrados à API e restaura a sessão
ao abrir o aplicativo. Os dados de listas ainda ficam em memória e os demais
cadastros em armazenamento local do navegador, sem separação por conta nesta etapa.
Persistência das compras por usuário, recuperação de senha, verificação de email
e compartilhamento serão entregas posteriores.

## Verificação

`npm test` no backend verifica hashing. `npm run test:integration` exige o banco
com migrations aplicadas e testa HTTP com Fastify inject e persistência real.
Execute apenas em banco de desenvolvimento/teste. Os registros criados têm email
único e são removidos ao final. `npm run build` verifica e compila o backend.
