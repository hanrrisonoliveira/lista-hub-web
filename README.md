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

## Deploy na Vercel com Services

Importe o repositório com **Root Directory `./`** e **Application Preset
Services**. O `vercel.json` da raiz configura dois serviços no mesmo domínio:

| Serviço | Diretório | Rotas públicas |
| --- | --- | --- |
| `backend` | `backend` | `/api` e `/api/*` |
| `frontend` | `frontend` | Demais caminhos, incluindo `/` |

O roteamento preserva o caminho original: `/api/auth/login` chega ao Fastify
como `/api/auth/login`. O frontend chama a API pelo navegador, com URLs relativas
e cookies na mesma origem. Não há chamadas entre funções de serviços, portanto
não há bindings internos. Não configure URLs internas em variáveis `VITE_*`.
O `API_PROXY_TARGET` do Vite continua exclusivo do desenvolvimento local/Docker.

O entrypoint do backend é `src/server.mts`; `src/build-app.mts` apenas constrói a
aplicação. A fábrica fica fora dos nomes de entrypoint detectados pelo Fastify
na Vercel, para que a CLI selecione o servidor que realmente escuta requisições.
Seu build gera o Prisma Client antes de compilar. O frontend gera `dist`.
O build do backend limpa `dist` antes de compilar, para remover saídas antigas
de arquivos renomeados, como `server.js` após a migração para `server.mjs`.
Os dois serviços usam `npm ci --include=dev` para instalar as ferramentas de
build (TypeScript, Vite e Prisma), inclusive com `NODE_ENV=production`.
Todos os módulos da API usam `.mts` e compilam para `.mjs`, explicitamente ESM,
incluindo os imports internos. O backend inclui seu `package.json` no pacote da
função. Mantenha o pacote npm e o lockfile em `backend`, sem outro
`package.json` em `src`, para que a instalação use o diretório correto.
Em Services, o backend usa `outputDirectory: "."` para que o builder compile
o entrypoint em `src` em vez de mover a saída `dist` para a raiz da função e
separá-la de suas dependências. O build TypeScript continua verificando a API.
As rotas `/docs`, `/docs/json`, `/docs/yaml`, `/health` e `/health/ready` não são
encaminhadas publicamente ao backend nesta configuração. Swagger e health checks
continuam disponíveis ao acessar a API diretamente no desenvolvimento local.
Em produção, a API também não registra Swagger nem carrega seus plugins, para
que dependências da documentação não afetem a inicialização do serviço.
O frontend atual usa rotas no fragmento (`#`), sem necessidade de fallback
para caminhos de um router no navegador.

Configure Node.js 24.x e as variáveis no painel da Vercel, separadamente para
Production e Preview:

- `NODE_ENV=production`.
- `DATABASE_URL`: PostgreSQL gerenciado externo, com TLS e pool de conexões
  conforme as orientações do provedor. Não use o banco do Compose em produção.
- `DIRECT_URL`: conexão direta ao mesmo banco, usada pela CLI Prisma e migrations.
  No Neon, copie a URL com pooling desativado no painel. A configuração também
  aceita `DATABASE_URL_UNPOOLED` quando fornecida pela integração. A prioridade
  é `DIRECT_URL`, depois `DATABASE_URL_UNPOOLED`, depois `DATABASE_URL`.
- `WEB_ORIGIN`: origem HTTPS exata, sem caminho ou barra final. Configure a origem
  correspondente ao ambiente; previews com URLs diferentes exigem configuração
  própria e não são liberados automaticamente pela API.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`, `SMTP_USER` e
  `SMTP_PASSWORD`: serviço SMTP real com remetente verificado. Use porta 465
  com `SMTP_SECURE=true`, ou 587 com `SMTP_SECURE=false` e STARTTLS.
- `RECOVERY_WORKER_ENABLED=false`: desativa o timer da fila de recuperação. O
  entrypoint também o desativa automaticamente quando `VERCEL=1`.
- `CRON_SECRET`: segredo aleatório de pelo menos 32 caracteres. A Vercel o envia
  no cron diário de `/api/internal/recovery-emails`, que reprocessa e-mails de
  recuperação que falharam. Sem ele, essa rota não existe.

Não importe o `.env` local como configuração de produção. Use banco e credenciais
de teste nos previews, sem colocar segredos em variáveis públicas `VITE_*`.

Em cada deploy de **produção** da Vercel, o backend gera o Prisma Client, compila a
API e executa `npm run db:deploy:vercel`, que roda `prisma migrate deploy` apenas
quando `VERCEL_ENV=production`. Deploys de preview não alteram o banco; aplique as
migrations do banco de preview manualmente com `npm run db:deploy`. Somente as migrations pendentes
versionadas em `backend/prisma/migrations` são aplicadas. Se a compilação falhar,
as migrations não são executadas; se uma migration falhar, o build falha e a nova
versão não é publicada. A CLI usa a conexão direta configurada para o ambiente
(`DIRECT_URL` ou `DATABASE_URL_UNPOOLED`), com fallback para `DATABASE_URL`.
Configure bancos separados para Production e Preview: previews não devem usar a
conexão de produção. Novas mudanças de schema precisam
de migrations criadas em desenvolvimento e commitadas junto com o código.
Como o banco é alterado antes da publicação, mantenha as migrations compatíveis
com a versão ainda em execução; reverter um deploy não reverte o banco.
Para aplicar manualmente fora da Vercel, use `npm run db:deploy` em `backend`,
confirmando o banco de destino antes de executar.

Na Vercel, cada pedido de recuperação processa a fila de e-mails depois de enviar
a resposta (`waitUntil`), então o link chega sem worker externo e o tempo de
resposta não revela se o e-mail existe. Envios que falham são repetidos pelo cron
diário em `/api/internal/recovery-emails` (configure `CRON_SECRET`). O plano Hobby
da Vercel permite apenas crons diários; no Pro, aumente a frequência em
`vercel.json` para repetir falhas mais cedo. Fora da Vercel, em funções
serverless, continue executando `npm run emails:process` em `backend` com um
agendador externo.

Para verificar o conjunto localmente, use `vercel dev` na raiz com a CLI atualizada
e as variáveis de desenvolvimento disponíveis para o backend. Teste cadastro,
login, listas, logout e recuperação de senha no domínio publicado antes da liberação.
Consulte a [documentação de Services](https://vercel.com/docs/services),
o [roteamento](https://vercel.com/docs/services/routing) e
os [bindings](https://vercel.com/docs/services/bindings).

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

A recuperação está disponível em **Esqueci minha senha** na tela de login.
No Docker, os e-mails de teste aparecem em [Mailpit](http://localhost:8025).
O Mailpit recebe mensagens localmente; não envia para caixas reais.
Depois de atualizar as dependências e migrations, execute
`docker compose up --build -d` para iniciar a versão atualizada.

O link vale por 15 minutos e funciona uma única vez. Uma nova emissão invalida
o link anterior. Ao redefinir a senha, todas as sessões e links restantes são
revogados e uma confirmação é enviada por e-mail. A conta mantém suas listas,
marcas, categorias e modelos.

As solicitações retornam a mesma resposta para contas existentes, inexistentes
e que excederam o limite por e-mail (3 em 15 minutos). Há também limites por IP.
O token é armazenado somente como hash e enviado no fragmento da URL; o frontend
remove esse fragmento sensível após carregar. Se recarregar a página de
redefinição antes de salvar, abra o link do e-mail novamente.

Os envios são enfileirados no PostgreSQL e processados a cada 5 segundos pela
API, com até 5 tentativas. A fila persiste quando o servidor reinicia; o token
é criado no momento do envio. Sem SMTP configurado, a solicitação retorna 503.

Fora do Docker, configure `SMTP_HOST=localhost`, `SMTP_PORT=1025`,
`SMTP_SECURE=false` e `SMTP_FROM` conforme `backend/.env.example`, e inicie
o Mailpit com `docker compose up -d mailpit`.

Em produção, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`,
`SMTP_USER`, `SMTP_PASSWORD` e `WEB_ORIGIN` no backend. Use seu remetente
verificado e uma origem HTTPS. A conexão SMTP exige TLS em produção: porta 465
com `SMTP_SECURE=true`, ou porta 587 com `SMTP_SECURE=false` e STARTTLS obrigatório.

Se a API for executada em funções serverless fora da Vercel, desative o timer com
`RECOVERY_WORKER_ENABLED=false` e configure um worker ou agendador externo para
executar `npm run emails:process` em `backend` regularmente. Um timer dentro de
uma função não substitui um worker persistente. Hospedar o frontend na Vercel
não exige mudanças nesse fluxo se a API continuar em um servidor persistente.

Novas rotas:

| Método | Rota | Comportamento |
| --- | --- | --- |
| POST | `/api/auth/forgot-password` | Recebe `{ email }`, responde 202 com mensagem uniforme |
| POST | `/api/auth/reset-password` | Recebe `{ token, password }`, redefine senha e responde 204 |
| POST | `/api/auth/change-password` | Exige sessão e `{ currentPassword, password }`; altera senha, renova cookie e retorna usuário |

| Método | Rota                 | Comportamento                               |
| ------ | -------------------- | ------------------------------------------- |
| POST   | `/api/auth/register` | Cadastra e inicia sessão (201)              |
| POST   | `/api/auth/login`    | Inicia sessão (200)                         |
| GET    | `/api/auth/me`       | Retorna usuário da sessão ou 401            |
| POST   | `/api/auth/logout`   | Revoga a sessão atual e remove cookie (204) |

Cadastro recebe `{ "name": "Maria", "email": "maria@example.com", "password": "minha senha longa" }`.
Login recebe `{ "email": "maria@example.com", "password": "minha senha longa" }`.
Criação, alteração e redefinição de senha: 8 a 32 caracteres; nome: 1 a 80 caracteres; email: até 254 caracteres.
Emails são normalizados para minúsculas; senhas não são aparadas ou normalizadas.

Após entrar, **Meu perfil** no menu lateral abre `/perfil`, com nome, e-mail e formulário
de alteração de senha (senha atual, nova senha e confirmação). A nova senha deve
ser diferente da atual. A alteração encerra os outros acessos, invalida links de
recuperação pendentes e mantém o usuário conectado com uma sessão renovada.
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
de sessão. Sessões duram no máximo 7 dias por padrão, sem renovação automática; logout
revoga apenas a sessão atual. Sessões também expiram após 30 minutos de inatividade.
Cada conta mantém até 5 sessões simultâneas; novos logins revogam as mais antigas.
Sessões expiradas ou inativas de um usuário são removidas no próximo login.
A API valida origem e header nas escritas e limita tentativas por IP.
Login aceita até 10 tentativas por email normalizado e IP em uma janela de
15 minutos, incluindo emails inexistentes e tentativas bem-sucedidas. Assim, erros
de outra pessoa não bloqueiam o dono da conta em seu próprio IP. Um segundo limite,
de 50 tentativas por email em qualquer IP, contém tentativas distribuídas. Os
contadores são atômicos e compartilhados no PostgreSQL, inclusive entre instâncias
da API. A sessão registra atividade no máximo uma vez por minuto, evitando uma
escrita no banco a cada requisição. Entradas vencidas são limpas ao realizar novos logins.
Eventos de login, cadastro, logout, acesso negado e rate limit são registrados
sem incluir senha, email, cookie ou token nos campos dos eventos de segurança.
Em produção, frontend e API devem ser servidos na mesma origem ou em subdomínios
do mesmo site, com HTTPS e `WEB_ORIGIN` correspondente. Clientes nativos podem
usar o cookie retornado, enviando o mesmo header nas escritas.

## Listas de compras

Todas as rotas abaixo exigem a sessão do usuário. As escritas exigem também
`X-Requested-With: Listahub`, como na autenticação. Uma lista ou item que não
pertence à conta retorna 404.

| Método | Rota | Ação |
| --- | --- | --- |
| GET | `/api/lists` | Listas da conta: `{ lists: [...] }`. Listas em andamento vêm com itens; finalizadas e arquivadas vêm com `items: []`, `itemsLoaded: false` e totais em `summary` |
| POST | `/api/lists` | Criar lista: `{ name, type?, category?, budget?, items? }` (201) |
| GET | `/api/lists/:id` | Consultar lista com todos os itens |
| POST | `/api/lists/:id/complete` | Finalizar, mesmo com produtos pendentes |
| POST | `/api/lists/:id/archive` | Arquivar lista finalizada |
| POST | `/api/lists/:id/restore` | Restaurar como finalizada |
| POST | `/api/lists/:id/reopen` | Reabrir para edição e continuação da compra |
| PATCH | `/api/lists/:id` | Alterar nome, categoria e/ou orçamento; enviar `type` retorna 400 |
| DELETE | `/api/lists/:id` | Excluir lista e seus itens (204) |
| POST | `/api/lists/:id/items` | Adicionar produto (201) |
| PATCH | `/api/lists/:id/items/:itemId` | Editar produto ou status de comprado |
| DELETE | `/api/lists/:id/items/:itemId` | Excluir produto (204) |

Criação de produto recebe `{ name, quantity, price, category?, brand?,
alternativeBrand?, purchased? }`. Quantidade é inteira entre 1 e 999;
preço e orçamento são não negativos, com até duas casas decimais.
Nomes têm até 80 caracteres. Marcas podem receber `null` para remover o vínculo.
Respostas de criação/edição retornam `{ list: { id, name, type, category, budget, completedAt, archivedAt, items } }`;
preços e orçamento são números na API e `Decimal(12,2)` no PostgreSQL.
Criar uma lista com itens (até 500) salva tudo em uma única operação atômica.
Cada lista tem uma categoria livre e opcional de até 80 caracteres, independente
das categorias dos produtos: por exemplo, **Mercado**, **Escola** ou **Casa**.
O campo aparece ao criar/editar uma lista e ao gerar uma compra pelo modelo mensal,
com sugestões das categorias de listas já usadas pela conta. Espaços são normalizados;
um campo vazio fica como **Sem categoria**. A categoria aparece nos cartões e nos
detalhes. A visão geral e as páginas de finalizadas/arquivadas oferecem filtro por
categoria, sem distinguir maiúsculas/minúsculas, com contadores e opção de limpar.
Na visão geral, os indicadores acompanham as listas da categoria selecionada.
A categoria é preservada ao finalizar, arquivar, restaurar e reabrir uma lista.
A migration `20261016000200_list_category` adiciona o campo com o padrão
**Sem categoria** nas listas existentes, sem alterar os produtos. Gere o Prisma
Client e aplique as migrations antes de executar a nova API (`npm run db:generate`
e `npm run db:deploy` em `backend`).

Listas novas ficam em andamento até o usuário escolher **Finalizar lista**. A confirmação
mostra produtos pendentes e o total efetivamente comprado, sem alterar as quantidades.
As páginas **Listas finalizadas** e **Listas arquivadas** separam o histórico do
planejamento. A visão geral e seus indicadores consideram apenas listas
em andamento. Listas finalizadas e arquivadas ficam disponíveis para consulta;
edições retornam 409 `LIST_CLOSED` até a reabertura. Arquivar uma lista em andamento
retorna 409 `LIST_NOT_COMPLETED`. As ações são idempotentes e retornam 200 com `{ list }`.
Restaurar mantém a finalização; reabrir remove a finalização e o arquivamento.
Renomear/excluir marcas e categorias preserva os produtos das listas finalizadas.

A migration `20261016000100_list_lifecycle` adiciona as datas de finalização e
arquivamento. Listas antigas com pelo menos um produto e todos comprados são
preservadas como finalizadas, usando `updatedAt` como data de referência; nenhuma
lista é arquivada automaticamente. Gere o Prisma Client e aplique a migration
antes de iniciar a nova versão: `npm run db:generate` e `npm run db:deploy` em `backend`.
O arquivamento preserva registros e continua contando no limite de listas da conta.

O menu lateral oferece **Listas finalizadas** e **Listas arquivadas**, com contadores
e acesso a páginas próprias, inclusive no menu móvel. Essas páginas exibem somente
o histórico e suas ações, sem os indicadores e os cartões de planejamento mensal.
A seção **Listas em andamento** fica acima de **Listas finalizadas** e mostra
somente os nomes das listas ativas, com contador e opção de criar uma lista.
As rotas `/listas-finalizadas` e `/listas-arquivadas` preservam o destino ao
recarregar e ao usar Voltar/Avançar. Links antigos com `/visao-geral?status=completed`
ou `/visao-geral?status=archived` são redirecionados para as páginas correspondentes.
O acesso **Visão geral** continua abrindo as listas em andamento.

O menu distingue **Cadastros de listas → Categorias de listas** de
**Cadastros de produtos → Categorias de produtos / Marcas de produtos**, no desktop
e no menu móvel. `/categorias-de-listas` permite cadastrar, renomear e excluir
categorias mesmo sem nenhuma lista criada. O cadastro é persistido por conta;
digitar uma categoria nova ao criar/editar uma lista também a cadastra automaticamente.
Nomes são normalizados e não se repetem por conta, desconsiderando maiúsculas/minúsculas.
“Sem categoria” é uma opção fixa. Há um limite de 200 categorias de listas
personalizadas, incluindo cadastros automáticos; exceder o limite reverte a operação
com 409 `QUOTA_EXCEEDED`.

Renomear uma categoria atualiza somente as listas em andamento; excluir move essas
listas para “Sem categoria”. Produtos, modelos e listas finalizadas/arquivadas
são preservados. Reabrir uma lista registra novamente sua categoria histórica caso
ela tenha sido excluída do cadastro. A migration `20261016000300_list_categories_catalog`
cria o cadastro a partir dos nomes já usados pelas listas existentes, sem alterar as listas.

| Método | Rota | Ação |
| --- | --- | --- |
| GET | `/api/list-categories` | Consultar `{ listCategories: string[] }` |
| POST | `/api/list-categories` | Cadastrar com `{ name }` (201; idempotente) |
| PATCH | `/api/list-categories/:name` | Renomear com `{ name }` e atualizar listas em andamento |
| DELETE | `/api/list-categories/:name` | Excluir e mover listas em andamento para Sem categoria |

Essas rotas exigem sessão e o header `X-Requested-With: Listahub` nas escritas.
O parâmetro `:name` usa `encodeURIComponent`; nomes têm até 80 caracteres.
As escritas retornam `{ listCategories }` e preservam o isolamento entre contas.

O limite de 500 também vale para adições individuais, inclusive concorrentes.
Por padrão, cada conta pode ter 100 listas, 200 categorias (incluindo
“Sem categoria”) e 500 marcas. As cotas também se aplicam a cadastros gerados por
produtos e pelo modelo mensal; excedê-las retorna 409 `QUOTA_EXCEEDED` e reverte
a operação inteira. Excluir registros libera espaço. Dados antigos não são apagados.

`SESSION_IDLE_MINUTES` aceita 1–1440; `MAX_SESSIONS_PER_USER`, 1–20;
`MAX_LISTS_PER_USER`, 1–100; `MAX_CATEGORIES_PER_USER`, 1–200; e
`MAX_BRANDS_PER_USER`, 1–500. Os valores padrão estão em `backend/.env.example`.
O Compose usa esses mesmos padrões; para mudá-los, configure o ambiente do serviço backend.

A migration `20261013000400_security` adiciona a última atividade das sessões
e o contador de login. Sessões existentes são invalidadas porque sua última
atividade é desconhecida; usuários precisam entrar novamente. Gere o cliente
Prisma e aplique as migrations antes de iniciar esta versão (`npm run db:generate`
e `npm run db:deploy`), ou reconstrua o backend com Docker Compose.
O plano de reversão está em `backend/prisma/rollbacks/20261013000400_security.sql`.
Pare a API, execute o SQL de reversão e restaure a versão anterior. Para reinstalar
esta migration após reversão manual, use `prisma migrate resolve --rolled-back
20261013000400_security` somente após verificar que a reversão foi concluída.
Sessões invalidadas não são reativadas pela reversão.

## Escopo desta entrega

O frontend oferece autenticação e listas de compras persistidas por usuário,
incluindo edição de listas e produtos, orçamento, status de compra e exclusão.
As listas são restauradas ao abrir a conta e descartadas da tela no logout.
Os modelos podem gerar uma nova lista persistida com produtos pendentes.

Categorias, marcas e modelos são persistidos no PostgreSQL por usuário e
restaurados ao abrir a conta, inclusive em outro navegador. Renomear ou excluir
uma categoria/marca atualiza os produtos nas listas e nos modelos em uma
única transação (categorias, apenas nos do mesmo tipo). A categoria “Sem categoria” é fixa; excluir outra categoria move
seus produtos para ela. Excluir uma marca remove a marca preferida/alternativa
dos produtos vinculados, sem excluir os produtos. Nomes são normalizados e não
se repetem por conta, desconsiderando maiúsculas/minúsculas.

Novas contas começam apenas com “Sem categoria”. As categorias sugeridas nas
primeiras versões não são mais cadastradas automaticamente. Contas existentes
preservam suas categorias e os produtos vinculados; o usuário pode excluir
as categorias que não utiliza pela tela de categorias de produtos.

Produtos novos registram suas categorias e marcas automaticamente. A migration
`20261013000300_planning` cria os cadastros para contas existentes a partir das
listas persistidas e adicionou as categorias iniciais daquela versão. Essa migration
histórica permanece inalterada. Os antigos dados exclusivos
do `localStorage` não são importados automaticamente, pois não identificam a conta
proprietária; precisam ser cadastrados novamente na conta correta.

Todas as rotas abaixo exigem sessão; escritas exigem `X-Requested-With: Listahub`.
O parâmetro `:name` é o nome atual com codificação URL (`encodeURIComponent`).

| Método | Rota | Ação |
| --- | --- | --- |
| GET | `/api/categories` | Consultar categorias do tipo (`?type=`, padrão MARKET): `{ categories: string[] }` |
| POST | `/api/categories` | Cadastrar categoria com `{ name }` (201; idempotente) |
| PATCH | `/api/categories/:name` | Renomear com `{ name }` e atualizar produtos |
| DELETE | `/api/categories/:name` | Excluir e atualizar produtos |
| PUT | `/api/categories/order` | Salvar a ordem com `{ names }` |
| GET | `/api/brands` | Consultar marcas: `{ brands: string[] }` |
| POST | `/api/brands` | Cadastrar marca com `{ name }` (201; idempotente) |
| PATCH | `/api/brands/:name` | Renomear com `{ name }` e atualizar produtos |
| DELETE | `/api/brands/:name` | Excluir e remover dos produtos |
| GET | `/api/templates` | Modelos da conta, por ordem de criação: `{ templates: [{ id, name, type, items }] }` |
| POST | `/api/templates` | Criar modelo com `{ name, type?, items? }` (201, `{ template }`) |
| PUT | `/api/templates/:id` | Substituir nome e itens com `{ name, items }` (200, `{ template }`); enviar `type` retorna 400 |
| DELETE | `/api/templates/:id` | Excluir modelo e seus itens (204) |
| GET | `/api/suggestions` | Sugestões de produtos de todas as listas do tipo (`?type=`, padrão MARKET) |
| GET | `/api/monthly-template` | Compatibilidade: `{ template: { name, items } }` do modelo MARKET mais antigo (com `id` e `type` quando existe) |
| PUT | `/api/monthly-template` | Compatibilidade: substituir esse modelo com `{ name, items }`; cria se a conta não tiver |

Escritas nos cadastros retornam o cadastro atualizado. Cada modelo aceita
até 500 produtos, com os mesmos limites de nome, quantidade e preço das listas;
produtos não têm `purchased` e podem enviar `id` UUID para preservar sua identidade.
Salvar o modelo é atômico e retorna `{ template }`. A geração de uma lista usa o
modelo carregado da conta e cria os produtos como pendentes pela rota de listas.

### Tipos de lista

Toda lista tem um tipo, definido na criação e imutável: **MARKET** (padrão,
compras de mercado), **SHOPPING** (compras gerais) ou **CHECKLIST** (lista de
tarefas). `POST /api/lists` aceita `type` opcional e toda resposta de lista
inclui `type`; `PATCH /api/lists/:id` com `type` retorna 400. Em MARKET e
SHOPPING, `quantity` e `price` são obrigatórios ao criar produtos (400
`VALIDATION_ERROR` se faltarem). Em CHECKLIST só `name` é obrigatório: a API
grava sempre quantidade 1, preço 0, sem marca/marca alternativa e orçamento 0,
ignorando os valores enviados. O item é marcado como feito com `purchased: true`
(`purchasedQuantity` passa a 1); enviar apenas `purchasedQuantity` maior que 0
também marca como feito.

As sugestões (`GET /api/suggestions?type=`) e as categorias de produtos são
separadas por tipo; tipo inválido retorna 400. Todas as rotas `/api/categories`
(GET, POST, PATCH, DELETE e PUT `/order`) aceitam `?type=` (padrão MARKET).
Renomear ou excluir uma categoria afeta apenas as listas em andamento e os
modelos daquele tipo; “Sem categoria” existe em todos. As marcas continuam
compartilhadas, e a cota de categorias por conta soma todos os tipos.

### Modelos

Cada conta pode ter até 50 modelos (409 `QUOTA_EXCEEDED` ao exceder), de
qualquer tipo, listados por ordem de criação. O tipo é definido na criação e
não muda (`type` em `PUT` retorna 400). Os itens aceitam `id` UUID para preservar
a identidade; o `id` de um item de outro modelo retorna 404 e ids repetidos
retornam 400. Modelo de outra conta ou inexistente retorna 404. As rotas
`/api/monthly-template` continuam por compatibilidade e apontam para o modelo
MARKET mais antigo da conta.

A migration `20261213000100_list_types` cria o enum `ListType`, adiciona `type`
(padrão MARKET) a listas, categorias e modelos e `createdAt` aos modelos. A
unicidade de categorias passa a ser por conta, tipo e nome, e a conta deixa de ter
um único modelo. Contas existentes mantêm tudo como MARKET.

> **Aviso de deploy:** a migration roda antes da publicação e troca índices
> únicos. Entre a migration e a publicação, a versão anterior pode responder erro
> 500 ao salvar o modelo mensal, cadastrar uma categoria de produto ou salvar a
> ordem. Nada é perdido: basta repetir a ação após a publicação.

Verificação de email e compartilhamento ficam para entregas posteriores.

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

O workflow `.github/workflows/ci.yml` executa, em cada pull request e push na
`main`, lint, testes e build do frontend; lint, typecheck, testes unitários,
migrations e testes de integração do backend contra um PostgreSQL 17; e
`npm audit` das dependências de produção das duas pastas.

`npm test` no backend verifica hashing, origens, Swagger e eventos de segurança. `npm run test:integration` exige o banco
com migrations aplicadas e testa autenticação, listas, tipos de lista, itens, categorias, marcas,
modelos, validação, isolamento entre contas e persistência real com Fastify inject.
Também verifica cotas concorrentes, reversão atômica ao exceder limites, login
distribuído entre IPs/instâncias, sessões simultâneas e inatividade. O teste de
migration cria um schema isolado dentro de uma transação, verifica expiração,
rollback e reaplicação, e desfaz o schema ao terminar.
Execute apenas em banco de desenvolvimento/teste. Os registros criados têm email
único e são removidos ao final. `npm run build` verifica e compila o backend.

## Correções de segurança: logs, limites compartilhados e rollback

Os logs automáticos registram somente método e template da rota. Query strings,
valores dos parâmetros de caminho, mensagens, stacks e causas brutas de erros
não são registrados. IDs de requisição e eventos de segurança continuam disponíveis
para correlação; o diagnóstico deve usar esses identificadores sem registrar secrets.
Rotas inexistentes retornam uma mensagem genérica, sem repetir a URL.

Em produção, os limites globais por IP e os limites das rotas de autenticação usam
contadores atômicos no PostgreSQL, compartilhados entre instâncias. Os IPs são
armazenados como hashes; os contadores expirados são removidos em lotes limitados.
Desenvolvimento e testes comuns mantêm o store em memória. Os limites por email
continuam persistidos separadamente. Se o store de produção falhar, a requisição
é recusada; não há fallback que desative a proteção.

Antes de publicar, aplique `20261014000200_request_rate_limit` com
`npm run db:deploy` e gere o cliente Prisma com `npm run db:generate`.
O build da Vercel já executa esses passos. O rate limit adiciona operações ao banco
por requisição; monitore latência, pool de conexões e capacidade na hospedagem.

`TRUSTED_PROXY_CIDRS` aceita uma lista separada por vírgulas dos IPs ou CIDRs dos
proxies efetivamente verificados na infraestrutura. Vazio significa que
`X-Forwarded-For` não é confiável. Não use confiança irrestrita, `true` ou redes
`/0`. Confirme que o proxy sobrescreve headers fornecidos pelo cliente e que o IP
efetivo distingue usuários reais antes de configurar a variável em produção.
A auditoria não inspecionou a cadeia de proxies da conta de hospedagem.

Todas as migrações possuem scripts de reversão e teste de reaplicação em schema
isolado. Consulte [o procedimento de rollback](backend/prisma/rollbacks/README.md)
antes de utilizá-los. Eles não são executados automaticamente e alguns removem
dados: exigem backup restaurado em ambiente isolado, exportações verificadas e
escritas suspensas. Isso não substitui o teste de restauração do backup do provedor.

## Aplicativo instalável e uso sem conexão

O frontend é um PWA: tem manifest, ícones e um service worker (`public/sw.js`),
registrado apenas no build de produção. No celular, use **Adicionar à tela
inicial** para instalar. O service worker busca tudo na rede primeiro. Sem
conexão, ele usa a última cópia do app e das consultas `GET /api/*` (exceto
recuperação de senha e rotas internas), para que as listas possam ser
consultadas no mercado. Alterações continuam exigindo conexão. A cópia dos dados
é apagada no login, no logout e quando a API responde 401.

## Navegação do frontend

O frontend usa React Router com BrowserRouter. As telas têm caminhos próprios:
`/login`, `/visao-geral`, `/listas-finalizadas`, `/listas-arquivadas`, `/listas/:listId`, `/modelos`, `/modelos/:templateId`, `/categorias`,
`/marcas`, `/recuperar-senha` e `/redefinir-senha`. `/modelo-mensal` redireciona
para `/modelos`. Voltar/Avançar usam o histórico
do navegador, e a URL identifica a lista ao recarregar. Rotas privadas exigem
autenticação; o logout substitui a rota atual por `/login`. O backend continua
validando o proprietário de cada recurso.

O serviço frontend em `vercel.json` tem fallback de suas rotas para `index.html`,
mantendo `/api` no serviço backend. Vite também oferece fallback no desenvolvimento
e preview. Em outra hospedagem, configure esse fallback preservando os arquivos
estáticos e as rotas da API. Valide o acesso direto a `/listas/:listId` após publicar.

Links antigos com `#/listas/...` ou `#/redefinir-senha?token=...` são convertidos
na abertura do aplicativo. Novos emails usam `/redefinir-senha#token=...` para
não enviar o token ao servidor na URL; após a leitura, o fragmento é removido e
o token fica apenas na memória da tela. Esse fragmento transporta o token,
não é usado como mecanismo de roteamento. Ao recarregar depois da remoção,
é necessário abrir novamente o link original do email.
