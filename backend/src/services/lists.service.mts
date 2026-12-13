import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.mjs";
import { registerLabels } from "./planning.service.mjs";
import { registerListCategory } from "./list-categories.service.mjs";
import { defaultListType, itemForType, newItemForType, type ListType } from "./list-types.mjs";
import { purchaseState } from "./purchase-state.mjs";
import { checkLimit, defaultLimits, maxItems, type AccountLimits } from "./security-limits.mjs";

export interface ItemInput {
  name: string;
  category?: string;
  brand?: string | null;
  alternativeBrand?: string | null;
  note?: string | null;
  quantity: number;
  price: number;
  purchased?: boolean;
  purchasedQuantity?: number;
}
export interface NewItemInput extends Omit<ItemInput, "quantity" | "price"> {
  quantity?: number;
  price?: number;
}
export interface ListInput {
  name: string;
  type?: ListType;
  category?: string;
  budget?: number;
  items?: NewItemInput[];
}
export type ListAction = "complete" | "archive" | "restore" | "reopen";
const include = {
  items: { orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }] },
};

type StoredList = Prisma.ShoppingListGetPayload<{ include: typeof include }>;
export interface ListSummary {
  itemCount: number;
  purchasedCount: number;
  plannedTotal: number;
  spentTotal: number;
}
const emptySummary: ListSummary = { itemCount: 0, purchasedCount: 0, plannedTotal: 0, spentTotal: 0 };
const cents = (value: number) => Math.round(value * 100) / 100;
const summarize = (items: StoredList["items"]): ListSummary => ({
  itemCount: items.length,
  purchasedCount: items.filter((item) => item.purchased).length,
  plannedTotal: cents(items.reduce((sum, item) => sum + item.quantity * Number(item.price), 0)),
  spentTotal: cents(items.reduce((sum, item) => sum + item.purchasedQuantity * Number(item.price), 0)),
});
// Closed lists (the history) are sent without items: only the summary is
// needed for the cards, and GET /api/lists/:id loads the items on demand.
const present = (list: StoredList, summary?: ListSummary) => ({
  id: list.id,
  name: list.name,
  type: list.type,
  category: list.category,
  budget: Number(list.budget),
  completedAt: list.completedAt?.toISOString() ?? null,
  archivedAt: list.archivedAt?.toISOString() ?? null,
  itemsLoaded: summary === undefined,
  summary: summary ?? summarize(list.items),
  items: list.items.map(
    ({
      id,
      name,
      category,
      brand,
      alternativeBrand,
      note,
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
      note: note ?? undefined,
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

  if (data.note !== undefined) data.note = itemNote(data.note);

  return data;
}

// Detalhe opcional, como "integral" ou "2 kg": texto em branco remove o detalhe.
export function itemNote(note?: string | null) {
  const value = note?.trim().replace(/\s+/g, " ");

  return value || null;
}

function listName(name: string) {
  const value = name.trim();

  if (!value)
    throw new AppError(400, "VALIDATION_ERROR", "Informe o nome da lista.");

  return value;
}

function listCategory(category?: string) {
  const value = category?.trim().replace(/\s+/g, " ") || "Sem categoria";

  if (value.length > 80)
    throw new AppError(400, "VALIDATION_ERROR", "Informe uma categoria de até 80 caracteres.");

  return value;
}

export class ListsService {
  constructor(private db: PrismaClient, private readonly limits: AccountLimits = defaultLimits) {}
  private async lockList(tx: Prisma.TransactionClient, userId: string, id: string) {
    const rows = await tx.$queryRaw<{ id: string; type: ListType; category: string; completedAt: Date | null; archivedAt: Date | null }[]>`
      SELECT id, type, category, "completedAt", "archivedAt" FROM "ShoppingList"
      WHERE id = ${id}::uuid AND "userId" = ${userId}::uuid FOR UPDATE`;

    if (!rows.length) throw missing();

    return rows[0];
  }
  private async editable(tx: Prisma.TransactionClient, userId: string, id: string) {
    const list = await this.lockList(tx, userId, id);

    if (list.completedAt)
      throw new AppError(409, "LIST_CLOSED", "Reabra a lista para editar seus dados e produtos.");

    return list;
  }
  async transition(userId: string, id: string, action: ListAction) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const list = await this.lockList(tx, userId, id);

      if (action === "archive" && !list.completedAt)
        throw new AppError(409, "LIST_NOT_COMPLETED", "Finalize a lista antes de arquivá-la.");
      if (action === "complete" && list.archivedAt)
        throw new AppError(409, "LIST_ARCHIVED", "Restaure a lista antes de finalizá-la.");

      if (action === "reopen") {
        const items = await tx.shoppingItem.findMany({
          where: { listId: id }, select: { category: true, brand: true, alternativeBrand: true },
        });

        await registerLabels(tx, userId, list.type, items, this.limits);
      }

      const data = action === "complete" ? { completedAt: list.completedAt ?? new Date() }
        : action === "archive" ? { archivedAt: list.archivedAt ?? new Date() }
          : action === "restore" ? { archivedAt: null }
            : { completedAt: null, archivedAt: null, category: await registerListCategory(tx, userId, list.category) };

      return present(await tx.shoppingList.update({ where: { id }, data, include }));
    });
  }
  async all(userId: string) {
    return this.db.$transaction(async (tx) => {
      const lists = await tx.shoppingList.findMany({
        where: { userId },
        include: { items: { ...include.items, where: { list: { completedAt: null } } } },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });
      const totals = await tx.$queryRaw<{ listId: string; itemCount: number; purchasedCount: number; plannedTotal: Prisma.Decimal; spentTotal: Prisma.Decimal }[]>`
        SELECT i."listId", count(*)::int AS "itemCount",
          (count(*) FILTER (WHERE i.purchased))::int AS "purchasedCount",
          COALESCE(sum(i.quantity * i.price), 0) AS "plannedTotal",
          COALESCE(sum(i."purchasedQuantity" * i.price), 0) AS "spentTotal"
        FROM "ShoppingItem" i JOIN "ShoppingList" l ON l.id = i."listId"
        WHERE l."userId" = ${userId}::uuid AND l."completedAt" IS NOT NULL
        GROUP BY i."listId"`;
      const summaries = new Map(totals.map((row) => [row.listId, {
        itemCount: row.itemCount,
        purchasedCount: row.purchasedCount,
        plannedTotal: Number(row.plannedTotal),
        spentTotal: Number(row.spentTotal),
      }]));

      return lists.map((list) => list.completedAt ? present(list, summaries.get(list.id) ?? emptySummary) : present(list));
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }
  // Itens de todas as listas da conta do mesmo tipo, com os dados do uso mais recente, para adicionar rápido.
  async suggestions(userId: string, type: ListType = defaultListType) {
    const rows = await this.db.$queryRaw<{
      name: string; category: string; brand: string | null; alternativeBrand: string | null; note: string | null;
      quantity: number; price: Prisma.Decimal; uses: number; lastUsedAt: Date;
    }[]>`
      SELECT * FROM (
        SELECT DISTINCT ON (lower(i.name)) i.name, i.category, i.brand, i."alternativeBrand", i.note,
          i.quantity, i.price, i."createdAt" AS "lastUsedAt",
          (count(*) OVER (PARTITION BY lower(i.name)))::int AS uses
        FROM "ShoppingItem" i JOIN "ShoppingList" l ON l.id = i."listId"
        WHERE l."userId" = ${userId}::uuid AND l.type = ${type}::"ListType"
        ORDER BY lower(i.name), i."createdAt" DESC, i.id DESC
      ) products
      ORDER BY uses DESC, "lastUsedAt" DESC, name
      LIMIT 60`;

    return rows.map((row) => ({
      name: row.name,
      category: row.category,
      brand: row.brand ?? undefined,
      alternativeBrand: row.alternativeBrand ?? undefined,
      note: row.note ?? undefined,
      quantity: row.quantity,
      price: Number(row.price),
      uses: row.uses,
      lastUsedAt: row.lastUsedAt.toISOString(),
    }));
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
      const type = input.type ?? defaultListType;
      // Items are sorted by creation time: distinct times keep the order in which they were sent.
      const start = Date.now() - (input.items?.length ?? 0);
      const items = (input.items ?? []).map((entry, index) => {
        const item = newItemForType(type, entry);

        return { ...clean(item), ...purchaseState(item), createdAt: new Date(start + index) };
      }) as (ItemInput & { createdAt: Date })[];

      checkLimit(items.length, maxItems);
      checkLimit(await tx.shoppingList.count({ where: { userId } }) + 1, this.limits.maxLists);
      const list = await tx.shoppingList.create({
        data: {
          userId,
          name: listName(input.name),
          type,
          category: await registerListCategory(tx, userId, listCategory(input.category)),
          budget: type === "CHECKLIST" ? 0 : input.budget ?? 0,
          items: { create: items },
        },
        include,
      });

      await registerLabels(tx, userId, type, items, this.limits);

      return present(list);
    });
  }
  async update(userId: string, id: string, input: Partial<Omit<ListInput, "type" | "items">>) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const { type } = await this.editable(tx, userId, id);

      return present(await tx.shoppingList.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: listName(input.name) } : {}),
          ...(input.category !== undefined ? { category: await registerListCategory(tx, userId, listCategory(input.category)) } : {}),
          ...(input.budget !== undefined ? { budget: type === "CHECKLIST" ? 0 : input.budget } : {}),
        },
        include,
      }));
    });
  }
  async remove(userId: string, id: string) {
    if (
      !(await this.db.shoppingList.deleteMany({ where: { id, userId } })).count
    )
      throw missing();
  }
  async addItem(userId: string, id: string, input: NewItemInput) {
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const { type } = await this.editable(tx, userId, id);
      const item = newItemForType(type, input);
      const data = clean(item) as ItemInput;

      checkLimit(await tx.shoppingItem.count({ where: { listId: id } }) + 1, maxItems);
      await tx.shoppingItem.create({
        data: { ...data, ...purchaseState(item), listId: id },
      });
      await registerLabels(tx, userId, type, [data], this.limits);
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
      const { type } = await this.editable(tx, userId, id);
      const item = itemForType(type, input);
      const data = clean(item);
      const current = await tx.shoppingItem.findFirst({
        where: { id: itemId, listId: id, list: { userId } },
      });

      if (!current) throw missing();
      if (
        !(
          await tx.shoppingItem.updateMany({
            where: { id: itemId, listId: id, list: { userId } },
            data: { ...data, ...purchaseState(item, current) },
          })
        ).count
      )
        throw missing();
      await registerLabels(tx, userId, type, [data], this.limits);
    });

    return this.get(userId, id);
  }
  async removeItem(userId: string, id: string, itemId: string) {
    await this.db.$transaction(async (tx) => {
      await this.editable(tx, userId, id);
      if (
        !(
          await tx.shoppingItem.deleteMany({
            where: { id: itemId, listId: id, list: { userId } },
          })
        ).count
      )
        throw missing();
    });
  }
}
