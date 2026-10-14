import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.mjs";
import { registerLabels } from "./planning.service.mjs";
import { purchaseState } from "./purchase-state.mjs";
import { checkLimit, defaultLimits, maxItems, type AccountLimits } from "./security-limits.mjs";

export interface ItemInput {
  name: string;
  category?: string;
  brand?: string | null;
  alternativeBrand?: string | null;
  quantity: number;
  price: number;
  purchased?: boolean;
  purchasedQuantity?: number;
}
export interface ListInput {
  name: string;
  budget?: number;
  items?: ItemInput[];
}
const include = {
  items: { orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }] },
};

type StoredList = Prisma.ShoppingListGetPayload<{ include: typeof include }>;
const present = (list: StoredList) => ({
  id: list.id,
  name: list.name,
  budget: Number(list.budget),
  items: list.items.map(
    ({
      id,
      name,
      category,
      brand,
      alternativeBrand,
      quantity,
      price,
      purchased,
      purchasedQuantity,
    }) => ({
      id,
      name,
      category,
      brand: brand ?? undefined,
      alternativeBrand: alternativeBrand ?? undefined,
      quantity,
      price: Number(price),
      purchased,
      purchasedQuantity,
    }),
  ),
});
const missing = () =>
  new AppError(404, "NOT_FOUND", "Lista ou produto não encontrado.");

function clean(input: Partial<ItemInput>) {
  const data = { ...input };

  for (const key of [
    "name",
    "category",
    "brand",
    "alternativeBrand",
  ] as const) {
    if (typeof data[key] === "string") {
      const value = data[key]!.trim().replace(/\s+/g, " ");

      if (!value)
        throw new AppError(400, "VALIDATION_ERROR", "Informe um nome válido.");
      data[key] = value;
    }
  }

  return data;
}

function listName(name: string) {
  const value = name.trim();

  if (!value)
    throw new AppError(400, "VALIDATION_ERROR", "Informe o nome da lista.");

  return value;
}

export class ListsService {
  constructor(private db: PrismaClient, private readonly limits: AccountLimits = defaultLimits) {}
  async all(userId: string) {
    return (
      await this.db.shoppingList.findMany({
        where: { userId },
        include,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      })
    ).map(present);
  }
  async get(userId: string, id: string) {
    const list = await this.db.shoppingList.findFirst({
      where: { id, userId },
      include,
    });

    if (!list) throw missing();

    return present(list);
  }
  async create(userId: string, input: ListInput) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const items = (input.items ?? []).map((item) => ({ ...clean(item), ...purchaseState(item) })) as ItemInput[];

      checkLimit(items.length, maxItems);
      checkLimit(await tx.shoppingList.count({ where: { userId } }) + 1, this.limits.maxLists);
      const list = await tx.shoppingList.create({
        data: {
          userId,
          name: listName(input.name),
          budget: input.budget ?? 0,
          items: { create: items },
        },
        include,
      });

      await registerLabels(tx, userId, items, this.limits);

      return present(list);
    });
  }
  async update(userId: string, id: string, input: Partial<ListInput>) {
    const result = await this.db.shoppingList.updateMany({
      where: { id, userId },
      data: {
        ...(input.name !== undefined ? { name: listName(input.name) } : {}),
        ...(input.budget !== undefined ? { budget: input.budget } : {}),
      },
    });

    if (!result.count) throw missing();

    return this.get(userId, id);
  }
  async remove(userId: string, id: string) {
    if (
      !(await this.db.shoppingList.deleteMany({ where: { id, userId } })).count
    )
      throw missing();
  }
  async addItem(userId: string, id: string, input: ItemInput) {
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      // Lock the owned parent against concurrent deletion before inserting.
      const owned = await tx.$queryRaw<
        { id: string }[]
      >`SELECT id FROM "ShoppingList" WHERE id = ${id}::uuid AND "userId" = ${userId}::uuid FOR UPDATE`;

      if (!owned.length) throw missing();
      checkLimit(await tx.shoppingItem.count({ where: { listId: id } }) + 1, maxItems);
      await tx.shoppingItem.create({
        data: { ...(clean(input) as ItemInput), ...purchaseState(input), listId: id },
      });
      await registerLabels(tx, userId, [clean(input)], this.limits);
    });

    return this.get(userId, id);
  }
  async updateItem(
    userId: string,
    id: string,
    itemId: string,
    input: Partial<ItemInput>,
  ) {
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const current = await tx.shoppingItem.findFirst({
        where: { id: itemId, listId: id, list: { userId } },
      });

      if (!current) throw missing();
      if (
        !(
          await tx.shoppingItem.updateMany({
            where: { id: itemId, listId: id, list: { userId } },
            data: { ...clean(input), ...purchaseState(input, current) },
          })
        ).count
      )
        throw missing();
      await registerLabels(tx, userId, [clean(input)], this.limits);
    });

    return this.get(userId, id);
  }
  async removeItem(userId: string, id: string, itemId: string) {
    if (
      !(
        await this.db.shoppingItem.deleteMany({
          where: { id: itemId, listId: id, list: { userId } },
        })
      ).count
    )
      throw missing();
  }
}
