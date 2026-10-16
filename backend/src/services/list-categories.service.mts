import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.mjs";
import { defaultCategory, normalizeName } from "./planning.service.mjs";
import { checkLimit } from "./security-limits.mjs";

export const maxListCategories = 200;
const key = (name: string) => normalizeName(name).toLocaleLowerCase("pt-BR");

// Caller holds the User row lock; implicit registrations share the same quota.
export async function registerListCategory(tx: Prisma.TransactionClient, userId: string, raw: string) {
  const name = normalizeName(raw);

  if (key(name) === key(defaultCategory)) return defaultCategory;
  const category = await tx.listCategory.upsert({
    where: { userId_key: { userId, key: key(name) } },
    create: { userId, name, key: key(name) }, update: {},
  });

  checkLimit(await tx.listCategory.count({ where: { userId } }), maxListCategories);

  return category.name;
}

export class ListCategoriesService {
  constructor(private readonly db: PrismaClient) {}

  async all(userId: string) {
    const categories = await this.db.listCategory.findMany({ where: { userId } });

    return [defaultCategory, ...categories.map((entry) => entry.name)].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  async create(userId: string, name: string) {
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      await registerListCategory(tx, userId, name);
    });

    return this.all(userId);
  }

  async change(userId: string, raw: string, replacement?: string) {
    const current = normalizeName(raw);
    const next = replacement === undefined ? undefined : normalizeName(replacement);

    if (key(current) === key(defaultCategory))
      throw new AppError(400, "FIXED_CATEGORY", "A categoria Sem categoria é fixa.");

    try {
      await this.db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
        const where = { userId_key: { userId, key: key(current) } };
        const category = await tx.listCategory.findUnique({ where });

        if (!category) throw new AppError(404, "NOT_FOUND", "Categoria de lista não encontrada.");
        if (next && key(next) !== key(current) &&
          (key(next) === key(defaultCategory) || await tx.listCategory.findUnique({ where: { userId_key: { userId, key: key(next) } } })))
          throw new AppError(409, "NAME_IN_USE", "Já existe uma categoria de lista com esse nome.");

        if (next) await tx.listCategory.update({ where, data: { name: next, key: key(next) } });
        else await tx.listCategory.delete({ where });
        await tx.shoppingList.updateMany({
          where: { userId, completedAt: null, category: { equals: category.name, mode: "insensitive" } },
          data: { category: next ?? defaultCategory },
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
        throw new AppError(409, "NAME_IN_USE", "Já existe uma categoria de lista com esse nome.");
      throw error;
    }

    return this.all(userId);
  }
}
