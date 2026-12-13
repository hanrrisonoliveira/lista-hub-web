import type { FastifyInstance } from "fastify";
import { requireAuth } from "../middlewares/auth.mjs";
import type { AuthService } from "../services/auth.service.mjs";
import type { ListsService } from "../services/lists.service.mjs";
import { listsController } from "../controllers/lists.controller.mjs";
import { listType, money, name, productProperties, typeQuery } from "./request-schemas.mjs";

const itemProperties = {
  ...productProperties,
  purchased: { type: "boolean" },
  purchasedQuantity: { type: "integer", minimum: 0, maximum: 999 },
};
const listCategory = { type: "string", maxLength: 80 };
const item = {
  type: "object",
  additionalProperties: false,
  // Quantity and price are checked by the service: checklists do not have them.
  required: ["name"],
  properties: itemProperties,
};
const params = (withItem = false) => ({
  type: "object",
  required: withItem ? ["id", "itemId"] : ["id"],
  properties: {
    id: { type: "string", format: "uuid" },
    ...(withItem ? { itemId: { type: "string", format: "uuid" } } : {}),
  },
});

export async function listsRoutes(
  app: FastifyInstance,
  service: ListsService,
  auth: AuthService,
) {
  const c = listsController(service);

  await app.register(async (routes) => {
    routes.addHook("onRequest", requireAuth(auth));
    routes.get("/api/lists", c.all);
    routes.get("/api/suggestions", { schema: { querystring: typeQuery } }, c.suggestions);
    routes.post(
      "/api/lists",
      {
        bodyLimit: 262144,
        schema: {
          body: {
            type: "object",
            additionalProperties: false,
            required: ["name"],
            properties: {
              name,
              type: listType,
              category: listCategory,
              budget: money,
              items: { type: "array", maxItems: 500, items: item },
            },
          },
        },
      },
      c.create,
    );
    routes.get("/api/lists/:id", { schema: { params: params() } }, c.get);
    for (const action of ["complete", "archive", "restore", "reopen"] as const)
      routes.post(`/api/lists/:id/${action}`, { schema: { params: params() } }, c.transition(action));
    routes.patch(
      "/api/lists/:id",
      {
        schema: {
          params: params(),
          body: {
            type: "object",
            additionalProperties: false,
            minProperties: 1,
            properties: { name, category: listCategory, budget: money },
          },
        },
      },
      c.update,
    );
    routes.delete("/api/lists/:id", { schema: { params: params() } }, c.remove);
    routes.post(
      "/api/lists/:id/items",
      { schema: { params: params(), body: item } },
      c.addItem,
    );
    routes.patch(
      "/api/lists/:id/items/:itemId",
      {
        schema: {
          params: params(true),
          body: {
            type: "object",
            additionalProperties: false,
            minProperties: 1,
            properties: itemProperties,
          },
        },
      },
      c.updateItem,
    );
    routes.delete(
      "/api/lists/:id/items/:itemId",
      { schema: { params: params(true) } },
      c.removeItem,
    );
  });
}
