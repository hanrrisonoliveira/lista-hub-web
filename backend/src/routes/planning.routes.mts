import type { FastifyInstance } from "fastify";
import { requireAuth } from "../middlewares/auth.mjs";
import type { AuthService } from "../services/auth.service.mjs";
import type { PlanningService, TemplateInput } from "../services/planning.service.mjs";
import { name, productProperties } from "./request-schemas.mjs";

const body = { type: "object", additionalProperties: false, required: ["name"], properties: { name } };
const params = { type: "object", required: ["name"], properties: { name } };

export async function planningRoutes(app: FastifyInstance, service: PlanningService, auth: AuthService) {
  await app.register(async (routes) => {
    routes.addHook("onRequest", requireAuth(auth));

    for (const kind of ["categories", "brands"] as const) {
      routes.get(`/api/${kind}`, async (req) => ({ [kind]: await service.catalog(req.authUser!.id, kind) }));
      routes.post<{ Body: { name: string } }>(`/api/${kind}`, { schema: { body } }, async (req, reply) => reply.code(201).send({ [kind]: await service.create(req.authUser!.id, kind, req.body.name) }));
      routes.patch<{ Params: { name: string }; Body: { name: string } }>(`/api/${kind}/:name`, { schema: { params, body } }, async (req) => ({ [kind]: await service.change(req.authUser!.id, kind, req.params.name, req.body.name) }));
      routes.delete<{ Params: { name: string } }>(`/api/${kind}/:name`, { schema: { params } }, async (req) => ({ [kind]: await service.change(req.authUser!.id, kind, req.params.name) }));
    }

    routes.put<{ Body: { names: string[] } }>("/api/categories/order", {
      schema: { body: {
        type: "object", additionalProperties: false, required: ["names"],
        properties: { names: { type: "array", maxItems: 500, items: name } },
      } },
    }, async (req) => ({ categories: await service.orderCategories(req.authUser!.id, req.body.names) }));
    routes.get("/api/monthly-template", async (req) => ({ template: await service.template(req.authUser!.id) }));
    routes.put<{ Body: TemplateInput }>("/api/monthly-template", {
      bodyLimit: 262144,
      schema: { body: {
        type: "object", additionalProperties: false, required: ["name", "items"],
        properties: { name, items: { type: "array", maxItems: 500, items: {
          type: "object", additionalProperties: false, required: ["name", "quantity", "price"],
          properties: {
            ...productProperties,
            id: { type: "string", format: "uuid" },
          },
        } } },
      } },
    }, async (req) => ({ template: await service.saveTemplate(req.authUser!.id, req.body) }));
  });
}
