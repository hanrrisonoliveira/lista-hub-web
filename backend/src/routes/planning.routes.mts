import type { FastifyInstance } from "fastify";
import { requireAuth } from "../middlewares/auth.mjs";
import type { AuthService } from "../services/auth.service.mjs";
import type { ListType } from "../services/list-types.mjs";
import type { NewTemplateInput, PlanningService, TemplateInput } from "../services/planning.service.mjs";
import { listType, name, productProperties, typeQuery } from "./request-schemas.mjs";

const body = { type: "object", additionalProperties: false, required: ["name"], properties: { name } };
const params = { type: "object", required: ["name"], properties: { name } };
const templateParams = { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } };
const templateItems = { type: "array", maxItems: 500, items: {
  // Quantity and price are checked by the service: checklists do not have them.
  type: "object", additionalProperties: false, required: ["name"],
  properties: {
    ...productProperties,
    id: { type: "string", format: "uuid" },
  },
} };
const templateBody = {
  type: "object", additionalProperties: false, required: ["name", "items"],
  properties: { name, items: templateItems },
};

interface TypeQuery { type?: ListType }

export async function planningRoutes(app: FastifyInstance, service: PlanningService, auth: AuthService) {
  await app.register(async (routes) => {
    routes.addHook("onRequest", requireAuth(auth));

    for (const kind of ["categories", "brands"] as const) {
      // Only product categories are split by list type; brands are shared.
      const querystring = kind === "categories" ? { querystring: typeQuery } : {};

      routes.get<{ Querystring: TypeQuery }>(`/api/${kind}`, { schema: { ...querystring } }, async (req) => ({ [kind]: await service.catalog(req.authUser!.id, kind, req.query.type) }));
      routes.post<{ Querystring: TypeQuery; Body: { name: string } }>(`/api/${kind}`, { schema: { ...querystring, body } }, async (req, reply) => reply.code(201).send({ [kind]: await service.create(req.authUser!.id, kind, req.body.name, req.query.type) }));
      routes.patch<{ Querystring: TypeQuery; Params: { name: string }; Body: { name: string } }>(`/api/${kind}/:name`, { schema: { ...querystring, params, body } }, async (req) => ({ [kind]: await service.change(req.authUser!.id, kind, req.params.name, req.body.name, req.query.type) }));
      routes.delete<{ Querystring: TypeQuery; Params: { name: string } }>(`/api/${kind}/:name`, { schema: { ...querystring, params } }, async (req) => ({ [kind]: await service.change(req.authUser!.id, kind, req.params.name, undefined, req.query.type) }));
    }

    routes.put<{ Querystring: TypeQuery; Body: { names: string[] } }>("/api/categories/order", {
      schema: { querystring: typeQuery, body: {
        type: "object", additionalProperties: false, required: ["names"],
        properties: { names: { type: "array", maxItems: 500, items: name } },
      } },
    }, async (req) => ({ categories: await service.orderCategories(req.authUser!.id, req.body.names, req.query.type) }));
    routes.get("/api/templates", async (req) => ({ templates: await service.templates(req.authUser!.id) }));
    routes.post<{ Body: NewTemplateInput }>("/api/templates", {
      bodyLimit: 262144,
      schema: { body: { ...templateBody, required: ["name"], properties: { ...templateBody.properties, type: listType } } },
    }, async (req, reply) => reply.code(201).send({ template: await service.createTemplate(req.authUser!.id, req.body) }));
    routes.put<{ Params: { id: string }; Body: TemplateInput }>("/api/templates/:id", {
      bodyLimit: 262144, schema: { params: templateParams, body: templateBody },
    }, async (req) => ({ template: await service.updateTemplate(req.authUser!.id, req.params.id, req.body) }));
    routes.delete<{ Params: { id: string } }>("/api/templates/:id", { schema: { params: templateParams } }, async (req, reply) => {
      await service.removeTemplate(req.authUser!.id, req.params.id);

      return reply.code(204).send();
    });
    // Kept for clients from before multiple templates: the oldest market template.
    routes.get("/api/monthly-template", async (req) => ({ template: await service.template(req.authUser!.id) }));
    routes.put<{ Body: TemplateInput }>("/api/monthly-template", {
      bodyLimit: 262144,
      schema: { body: templateBody },
    }, async (req) => ({ template: await service.saveTemplate(req.authUser!.id, req.body) }));
  });
}
