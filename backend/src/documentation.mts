import type { FastifyInstance } from "fastify";
import { sessionCookie } from "./middlewares/auth.mjs";

const error = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "object",
      required: ["code", "message"],
      properties: { code: { type: "string" }, message: { type: "string" } },
    },
  },
};
const list = {
  type: "object",
  required: ["id", "name", "type", "category", "budget", "completedAt", "archivedAt", "itemsLoaded", "summary", "items"],
  properties: {
    id: { type: "string", format: "uuid" },
    name: { type: "string", example: "Compras do mês" },
    type: { type: "string", enum: ["MARKET", "SHOPPING", "CHECKLIST"], description: "Tipo da lista, definido na criação. Em CHECKLIST, quantidade é sempre 1 e preço e orçamento são sempre 0." },
    category: { type: "string", example: "Mercado", description: "Categoria livre da lista, independente das categorias dos produtos. Padrão: Sem categoria." },
    budget: { type: "number", example: 500 },
    completedAt: { type: "string", format: "date-time", nullable: true },
    archivedAt: { type: "string", format: "date-time", nullable: true },
    itemsLoaded: {
      type: "boolean",
      description: "Falso nas listas finalizadas de GET /api/lists, que chegam com items vazio. Use GET /api/lists/:id para carregar os produtos.",
    },
    summary: {
      type: "object",
      required: ["itemCount", "purchasedCount", "plannedTotal", "spentTotal"],
      properties: {
        itemCount: { type: "integer", example: 12 },
        purchasedCount: { type: "integer", example: 5 },
        plannedTotal: { type: "number", example: 230.5, description: "Soma de quantidade × preço." },
        spentTotal: { type: "number", example: 120, description: "Soma de quantidade comprada × preço." },
      },
    },
    items: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "name", "category", "quantity", "price", "purchased", "purchasedQuantity"],
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", example: "Arroz" },
          category: { type: "string", example: "Mercearia" },
          brand: {
            type: "string",
            description: "Omitida quando não definida.",
          },
          alternativeBrand: {
            type: "string",
            description: "Omitida quando não definida.",
          },
          note: {
            type: "string",
            example: "integral, 1 kg",
            description: "Detalhe livre do produto, até 80 caracteres. Omitido quando vazio; envie null ou texto vazio para remover.",
          },
          quantity: { type: "integer", example: 2 },
          price: { type: "number", example: 18.9 },
          purchased: { type: "boolean", example: false },
          purchasedQuantity: { type: "integer", example: 0, description: "Quantidade efetivamente comprada; purchased indica se atingiu a quantidade planejada." },
        },
      },
    },
  },
};
const listResponse = {
  type: "object",
  required: ["list"],
  properties: { list },
};
const recurringProperties = Object.fromEntries(
  Object.entries(list.properties.items.items.properties).filter(([name]) => name !== "purchased" && name !== "purchasedQuantity"),
);
const template = {
  type: "object", required: ["name", "items"], properties: {
    id: { type: "string", format: "uuid" },
    name: { type: "string", example: "Viagem" },
    type: { type: "string", enum: ["MARKET", "SHOPPING", "CHECKLIST"] },
    items: { type: "array", items: {
      type: "object", required: ["id", "name", "category", "quantity", "price"], properties: recurringProperties,
    } },
  },
};
const templateResponse = { type: "object", required: ["template"], properties: { template } };
const templatesResponse = { type: "object", required: ["templates"], properties: { templates: { type: "array", items: template } } };
const suggestionsResponse = {
  type: "object", required: ["suggestions"], properties: { suggestions: {
    type: "array", maxItems: 60,
    description: "Itens das listas da conta do tipo informado (padrão MARKET), sem repetir nomes, com os dados do uso mais recente. Ordenados por usos e data.",
    items: {
      type: "object", required: ["name", "category", "quantity", "price", "uses", "lastUsedAt"],
      properties: {
        ...Object.fromEntries(Object.entries(recurringProperties).filter(([name]) => name !== "id")),
        uses: { type: "integer", example: 4, description: "Quantas vezes o produto apareceu nas listas." },
        lastUsedAt: { type: "string", format: "date-time" },
      },
    },
  } },
};
const operations: Record<string, [string, string]> = {
  "GET /api/suggestions": ["listSuggestions", "Consultar produtos usados recentemente"],
  "PUT /api/categories/order": ["orderCategories", "Definir a ordem das categorias no mercado"],
  "GET /api/list-categories": ["listListCategories", "Consultar categorias de listas"],
  "POST /api/list-categories": ["createListCategory", "Cadastrar categoria de lista"],
  "PATCH /api/list-categories/:name": ["renameListCategory", "Renomear categoria e atualizar listas em andamento"],
  "DELETE /api/list-categories/:name": ["deleteListCategory", "Excluir categoria e mover listas em andamento para Sem categoria"],
  "GET /api/categories": ["listCategories", "Consultar categorias da conta"],
  "POST /api/categories": ["createCategory", "Cadastrar categoria"],
  "PATCH /api/categories/:name": ["renameCategory", "Renomear categoria e seus produtos"],
  "DELETE /api/categories/:name": ["deleteCategory", "Excluir categoria e mover produtos para Sem categoria"],
  "GET /api/brands": ["listBrands", "Consultar marcas da conta"],
  "POST /api/brands": ["createBrand", "Cadastrar marca"],
  "PATCH /api/brands/:name": ["renameBrand", "Renomear marca e seus produtos"],
  "DELETE /api/brands/:name": ["deleteBrand", "Excluir marca e remover dos produtos"],
  "GET /api/templates": ["listTemplates", "Consultar modelos da conta"],
  "POST /api/templates": ["createTemplate", "Criar modelo com até 500 itens"],
  "PUT /api/templates/:id": ["updateTemplate", "Substituir nome e itens do modelo"],
  "DELETE /api/templates/:id": ["deleteTemplate", "Excluir modelo"],
  "GET /api/monthly-template": ["getMonthlyTemplate", "Consultar o modelo de mercado mais antigo (compatibilidade)"],
  "PUT /api/monthly-template": ["saveMonthlyTemplate", "Salvar o modelo de mercado mais antigo (compatibilidade)"],
  "POST /api/auth/register": ["register", "Cadastrar usuário e iniciar sessão"],
  "POST /api/auth/login": ["login", "Iniciar sessão"],
  "POST /api/auth/change-password": ["changePassword", "Alterar senha, renovar sessão atual e encerrar outros acessos"],
  "POST /api/auth/forgot-password": ["forgotPassword", "Solicitar link de recuperação (resposta uniforme)"],
  "POST /api/auth/reset-password": ["resetPassword", "Redefinir senha e revogar todas as sessões"],
  "GET /api/auth/me": ["currentUser", "Consultar usuário autenticado"],
  "POST /api/auth/logout": [
    "logout",
    "Encerrar sessão (também aceita ausência de sessão)",
  ],
  "GET /api/lists": [
    "listLists",
    "Consultar listas da conta com seus produtos",
  ],
  "POST /api/lists": ["createList", "Criar lista com até 500 produtos"],
  "GET /api/lists/:id": ["getList", "Consultar lista"],
  "POST /api/lists/:id/complete": ["completeList", "Finalizar lista preservando produtos pendentes"],
  "POST /api/lists/:id/archive": ["archiveList", "Arquivar lista finalizada"],
  "POST /api/lists/:id/restore": ["restoreList", "Restaurar lista arquivada como finalizada"],
  "POST /api/lists/:id/reopen": ["reopenList", "Reabrir lista para continuar as compras"],
  "PATCH /api/lists/:id": ["updateList", "Alterar nome, categoria ou orçamento da lista"],
  "DELETE /api/lists/:id": ["deleteList", "Excluir lista e seus produtos"],
  "POST /api/lists/:id/items": ["createItem", "Adicionar produto à lista"],
  "PATCH /api/lists/:id/items/:itemId": [
    "updateItem",
    "Alterar produto ou status de compra",
  ],
  "DELETE /api/lists/:id/items/:itemId": ["deleteItem", "Excluir produto"],
  "GET /health": ["health", "Verificar disponibilidade da API"],
  "GET /health/ready": ["readiness", "Verificar conexão com o banco de dados"],
};
const examples: Record<string, object> = {
  changePassword: { currentPassword: "minha senha longa", password: "minha nova senha longa" },
  forgotPassword: { email: "maria@example.com" },
  resetPassword: { token: "a".repeat(43), password: "minha nova senha longa" },
  register: {
    name: "Maria",
    email: "maria@example.com",
    password: "minha senha longa",
  },
  login: { email: "maria@example.com", password: "minha senha longa" },
  createList: {
    name: "Compras do mês",
    category: "Mercado",
    budget: 500,
    items: [{ name: "Arroz", category: "Mercearia", quantity: 2, price: 18.9 }],
  },
  createTemplate: { name: "Viagem", type: "CHECKLIST", items: [{ name: "Passaporte", category: "Documentos" }] },
  updateTemplate: { name: "Viagem", items: [{ name: "Passaporte", category: "Documentos" }] },
  updateList: { budget: 600 },
  createItem: {
    name: "Arroz",
    category: "Mercearia",
    note: "integral, 1 kg",
    quantity: 2,
    price: 18.9,
  },
  updateItem: { purchased: true, brand: null },
  orderCategories: { names: ["Hortifrúti", "Padaria", "Mercearia", "Limpeza", "Sem categoria"] },
};

export async function registerDocumentation(app: FastifyInstance) {
  const { default: swagger } = await import("@fastify/swagger");
  const { default: swaggerUi } = await import("@fastify/swagger-ui");

  await app.register(swagger, {
    openapi: {
      openapi: "3.0.3",
      info: {
        title: "ListaHub API",
        version: "0.1.0",
        description:
          "API de autenticação e listas de compras. Faça login ou cadastro pelo Try it out para receber o cookie HttpOnly de sessão. O navegador o envia automaticamente nas próximas requisições. Escritas exigem X-Requested-With: Listahub e uma origem permitida. Novas senhas têm 8 a 32 caracteres. O login aceita senhas anteriores de até 128 caracteres. Valores monetários aceitam até duas casas decimais. Erros seguem { error: { code, message } }.",
      },
      servers: [{ url: "/", description: "Servidor atual" }],
      tags: [{ name: "Autenticação" }, { name: "Listas" }, { name: "Planejamento" }, { name: "Saúde" }],
      components: {
        securitySchemes: {
          session: { type: "apiKey", in: "cookie", name: sessionCookie },
        },
      },
    },
    // Enrich only the documentation: response serializers and input validation
    // keep using the existing route schemas.
    transform: ({ schema: routeSchema, url, route }) => {
      const schema = routeSchema ?? {};
      const method = Array.isArray(route.method)
        ? route.method[0]
        : route.method;
      const operation = operations[`${method} ${url}`];

      if (!operation) return { schema: { ...schema, hide: true }, url };
      const lists = url.startsWith("/api/lists") || url === "/api/suggestions";
      const catalog = url.startsWith("/api/list-categories") ? "listCategories" : url.startsWith("/api/categories") ? "categories" : url.startsWith("/api/brands") ? "brands" : undefined;
      const templates = url.startsWith("/api/templates");
      const template = templates || url === "/api/monthly-template";
      const planning = Boolean(catalog) || template;
      const health = url.startsWith("/health");
      const write = !["GET", "HEAD", "OPTIONS"].includes(method);
      const authenticated = lists || planning || url === "/api/auth/me" || url === "/api/auth/change-password";
      const response: Record<string, unknown> = {
        ...(schema.response as Record<string, unknown> | undefined),
        429: {
          ...error,
          description: "Limite de requisições excedido (RATE_LIMITED).",
        },
        500: { ...error, description: "Falha interna (INTERNAL_ERROR)." },
      };

      if (write || schema.params)
        response[400] = {
          ...error,
          description:
            "Campos ou requisição inválidos (VALIDATION_ERROR ou BAD_REQUEST).",
        };

      if (write) {
        response[403] = {
          ...error,
          description: "Origem ou header não permitido (FORBIDDEN_ORIGIN).",
        };
        response[413] = {
          ...error,
          description:
            "Corpo excede 16 KiB, ou 256 KiB na criação de lista (BAD_REQUEST).",
        };
      }

      if (authenticated || url === "/api/auth/login")
        response[401] = {
          ...error,
          description:
            "Sessão ausente/expirada (UNAUTHORIZED) ou credenciais inválidas (INVALID_CREDENTIALS).",
        };
      if (url === "/api/auth/register")
        response[409] = {
          ...error,
          description: "E-mail já cadastrado (EMAIL_IN_USE).",
        };
      if (url === "/api/auth/forgot-password")
        response[503] = { ...error, description: "Recuperação indisponível (RECOVERY_UNAVAILABLE)." };
      if ((lists || planning) && (schema.params || method === "PUT"))
        response[404] = {
          ...error,
          description:
            "Lista/produto inexistente ou pertencente a outra conta (NOT_FOUND).",
        };
      if (planning) {
        if (templates && method === "DELETE") response[204] = { type: "null", description: "Operação concluída, sem corpo." };
        else response[method === "POST" ? 201 : 200] = template ? (templates && method === "GET" ? templatesResponse : templateResponse) : {
          type: "object", required: [catalog!], properties: { [catalog!]: { type: "array", items: { type: "string" } } },
        };
        if (write) response[409] = { ...error, description: "Nome já cadastrado (NAME_IN_USE)." };
      } else if (method === "DELETE" || url === "/api/auth/logout" || url === "/api/auth/reset-password")
        response[204] = {
          type: "null",
          description: "Operação concluída, sem corpo.",
        };
      else if (url === "/api/suggestions") response[200] = suggestionsResponse;
      else if (lists) {
        response[method === "POST" && (url === "/api/lists" || url.endsWith("/items")) ? 201 : 200] =
          method === "GET" && url === "/api/lists"
            ? {
              type: "object",
              required: ["lists"],
              properties: { lists: { type: "array", items: list } },
            }
            : listResponse;
      } else if (health)
        response[200] = {
          type: "object",
          required: ["status"],
          properties: { status: { type: "string", enum: ["ok"] } },
        };

      if ((lists || planning) && write)
        response[409] = { ...error, description: "Limite de cadastros excedido (QUOTA_EXCEEDED), nome em uso (NAME_IN_USE) ou situação da lista incompatível (LIST_CLOSED, LIST_NOT_COMPLETED, LIST_ARCHIVED)." };

      return {
        url,
        schema: {
          ...schema,
          operationId: operation[0],
          summary: operation[1],
          ...(schema.body
            ? {
              body: {
                ...(schema.body as object),
                example: examples[operation[0]],
              },
            }
            : {}),
          tags: [planning ? "Planejamento" : lists ? "Listas" : health ? "Saúde" : "Autenticação"],
          security: authenticated ? [{ session: [] }] : [],
          ...(write
            ? {
              headers: {
                type: "object",
                required: ["X-Requested-With"],
                properties: {
                  "X-Requested-With": {
                    type: "string",
                    enum: ["Listahub"],
                    default: "Listahub",
                  },
                },
              },
            }
            : {}),
          response,
        },
      };
    },
  });
  await app.register(swaggerUi, {
    routePrefix: "/docs",
    staticCSP: true,
    uiConfig: {
      docExpansion: "list",
      withCredentials: true,
      validatorUrl: null,
      requestInterceptor: function (request) {
        const outgoing = request as unknown as {
          method?: string;
          headers?: Record<string, string>;
        };
        const method = (outgoing.method ?? "GET").toUpperCase();

        if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
          outgoing.headers ??= {};
          outgoing.headers["X-Requested-With"] = "Listahub";
        }

        return request;
      },
    },
  });
}
