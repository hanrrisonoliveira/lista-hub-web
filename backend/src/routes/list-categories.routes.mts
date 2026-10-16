import type { FastifyInstance } from "fastify";
import { requireAuth } from "../middlewares/auth.mjs";
import type { AuthService } from "../services/auth.service.mjs";
import type { ListCategoriesService } from "../services/list-categories.service.mjs";
import { name } from "./request-schemas.mjs";

const body = { type: "object", additionalProperties: false, required: ["name"], properties: { name } };
const params = { type: "object", required: ["name"], properties: { name } };

export async function listCategoriesRoutes(app: FastifyInstance, service: ListCategoriesService, auth: AuthService) {
  await app.register(async (routes) => {
    routes.addHook("onRequest", requireAuth(auth));
    routes.get("/api/list-categories", async (req) => ({ listCategories: await service.all(req.authUser!.id) }));
    routes.post<{ Body: { name: string } }>("/api/list-categories", { schema: { body } }, async (req, reply) =>
      reply.code(201).send({ listCategories: await service.create(req.authUser!.id, req.body.name) }));
    routes.patch<{ Params: { name: string }; Body: { name: string } }>("/api/list-categories/:name", { schema: { params, body } }, async (req) =>
      ({ listCategories: await service.change(req.authUser!.id, req.params.name, req.body.name) }));
    routes.delete<{ Params: { name: string } }>("/api/list-categories/:name", { schema: { params } }, async (req) =>
      ({ listCategories: await service.change(req.authUser!.id, req.params.name) }));
  });
}
