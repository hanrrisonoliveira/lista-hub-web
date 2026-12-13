import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  ItemInput,
  NewItemInput,
  ListInput,
  ListsService,
  ListAction,
} from "../services/lists.service.mjs";

import type { ListType } from "../services/list-types.mjs";

type Params = { id: string; itemId: string };
type Request<B = never> = FastifyRequest<{ Params: Params; Body: B }>;

export function listsController(service: ListsService) {
  return {
    transition: (action: ListAction) => async (req: Request) => ({
      list: await service.transition(req.authUser!.id, req.params.id, action),
    }),
    suggestions: async (req: FastifyRequest<{ Querystring: { type?: ListType } }>) => ({
      suggestions: await service.suggestions(req.authUser!.id, req.query.type),
    }),
    all: async (req: Request) => ({
      lists: await service.all(req.authUser!.id),
    }),
    get: async (req: Request) => ({
      list: await service.get(req.authUser!.id, req.params.id),
    }),
    create: async (req: Request<ListInput>, reply: FastifyReply) =>
      reply
        .code(201)
        .send({ list: await service.create(req.authUser!.id, req.body) }),
    update: async (req: Request<Partial<ListInput>>) => ({
      list: await service.update(req.authUser!.id, req.params.id, req.body),
    }),
    remove: async (req: Request, reply: FastifyReply) => {
      await service.remove(req.authUser!.id, req.params.id);

      return reply.code(204).send();
    },
    addItem: async (req: Request<NewItemInput>, reply: FastifyReply) =>
      reply.code(201).send({
        list: await service.addItem(req.authUser!.id, req.params.id, req.body),
      }),
    updateItem: async (req: Request<Partial<ItemInput>>) => ({
      list: await service.updateItem(
        req.authUser!.id,
        req.params.id,
        req.params.itemId,
        req.body,
      ),
    }),
    removeItem: async (req: Request, reply: FastifyReply) => {
      await service.removeItem(
        req.authUser!.id,
        req.params.id,
        req.params.itemId,
      );

      return reply.code(204).send();
    },
  };
}
