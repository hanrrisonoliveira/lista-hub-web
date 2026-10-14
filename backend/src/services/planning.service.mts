import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.mjs";
import type { ItemInput } from "./lists.service.mjs";
import { checkCatalogLimits, checkLimit, defaultLimits, maxItems, type AccountLimits } from "./security-limits.mjs";

export const defaultCategory = "Sem categoria";
export const predefinedCategories = [defaultCategory, "Hortifruti", "Carnes e peixes", "Laticínios", "Padaria", "Mercearia", "Bebidas", "Congelados", "Limpeza", "Higiene pessoal", "Pets", "Outros"];

export const normalizeName = (name: string) => {
  const value = name.trim().replace(/\s+/g, " ");

  if (!value || value.length > 80)
    throw new AppError(400, "VALIDATION_ERROR", "Informe um nome de até 80 caracteres.");

  return value;
};

const key = (name: string) => normalizeName(name).toLocaleLowerCase("pt-BR");

export async function registerLabels(tx: Prisma.TransactionClient, userId: string, items: Partial<ItemInput>[], limits: AccountLimits = defaultLimits) {
  const categories = new Map<string, string>();
  const brands = new Map<string, string>();

  for (const item of items) {
    if (item.category) {
      const name = normalizeName(item.category);

      categories.set(key(name), name);
    }

    for (const value of [item.brand, item.alternativeBrand]) {
      if (!value) continue;
      const name = normalizeName(value);

      brands.set(key(name), name);
    }
  }

  if (categories.size) await tx.category.createMany({ data: [...categories].map(([key, name]) => ({ userId, key, name })), skipDuplicates: true });
  if (brands.size) await tx.brand.createMany({ data: [...brands].map(([key, name]) => ({ userId, key, name })), skipDuplicates: true });
  await checkCatalogLimits(tx, userId, limits);
}

type Catalog = "categories" | "brands";
export interface TemplateInput {
  name: string;
  items: (Omit<ItemInput, "purchased" | "purchasedQuantity"> & { id?: string })[];
}
const notFound = () => new AppError(404, "NOT_FOUND", "Cadastro não encontrado.");

export class PlanningService {
  constructor(private readonly db: PrismaClient, private readonly limits: AccountLimits = defaultLimits) {}

  async catalog(userId: string, kind: Catalog) {
    // Include labels from older lists and from products entered directly.
    const [entries, items, recurring] = await Promise.all([
      kind === "categories" ? this.db.category.findMany({ where: { userId } }) : this.db.brand.findMany({ where: { userId } }),
      this.db.shoppingItem.findMany({ where: { list: { userId } }, select: { category: true, brand: true, alternativeBrand: true } }),
      this.db.monthlyTemplateItem.findMany({ where: { template: { userId } }, select: { category: true, brand: true, alternativeBrand: true } }),
    ]);
    const names = [...entries.map((entry) => entry.name), ...[...items, ...recurring].flatMap((item) => kind === "categories" ? [item.category] : [item.brand, item.alternativeBrand])];
    const unique = new Map<string, string>();

    if (kind === "categories") unique.set(key(defaultCategory), defaultCategory);
    for (const name of names) if (name && !unique.has(key(name))) unique.set(key(name), normalizeName(name));

    return [...unique.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  async create(userId: string, kind: Catalog, raw: string) {
    const name = normalizeName(raw);
    const data = { userId, name, key: key(name) };

    // Idempotent registration also handles names inferred from existing items.
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      if (kind === "categories") await tx.category.upsert({ where: { userId_key: { userId, key: data.key } }, create: data, update: {} });
      else await tx.brand.upsert({ where: { userId_key: { userId, key: data.key } }, create: data, update: {} });
      await checkCatalogLimits(tx, userId, this.limits);
    });

    return this.catalog(userId, kind);
  }

  async change(userId: string, kind: Catalog, raw: string, replacement?: string) {
    const current = normalizeName(raw);
    const next = replacement === undefined ? undefined : normalizeName(replacement);

    if (kind === "categories" && key(current) === key(defaultCategory))
      throw new AppError(400, "FIXED_CATEGORY", "A categoria Sem categoria é fixa.");

    try {
      await this.db.$transaction(async (tx) => {
        // Serialize catalog/template changes for this account.
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
        const service = new PlanningService(tx as PrismaClient);
        const names = await service.catalog(userId, kind);

        if (!names.some((name) => key(name) === key(current))) throw notFound();
        if (next && key(next) !== key(current) && names.some((name) => key(name) === key(next)))
          throw new AppError(409, "NAME_IN_USE", "Já existe um cadastro com esse nome.");
        const where = { userId, key: key(current) };

        if (kind === "categories") {
          await tx.category.deleteMany({ where });
          if (next) await tx.category.create({ data: { userId, name: next, key: key(next) } });
          const category = { equals: current, mode: "insensitive" as const };

          await tx.shoppingItem.updateMany({ where: { list: { userId }, category }, data: { category: next ?? defaultCategory } });
          await tx.monthlyTemplateItem.updateMany({ where: { template: { userId }, category }, data: { category: next ?? defaultCategory } });
        } else {
          await tx.brand.deleteMany({ where });
          if (next) await tx.brand.create({ data: { userId, name: next, key: key(next) } });

          for (const field of ["brand", "alternativeBrand"] as const) {
            const match = { [field]: { equals: current, mode: "insensitive" as const } };

            await tx.shoppingItem.updateMany({ where: { list: { userId }, ...match }, data: { [field]: next ?? null } });
            await tx.monthlyTemplateItem.updateMany({ where: { template: { userId }, ...match }, data: { [field]: next ?? null } });
          }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
        throw new AppError(409, "NAME_IN_USE", "Já existe um cadastro com esse nome.");
      throw error;
    }

    return this.catalog(userId, kind);
  }

  async template(userId: string) {
    const template = await this.db.monthlyTemplate.findUnique({ where: { userId }, include: { items: { orderBy: { position: "asc" } } } });

    return {
      name: template?.name ?? "Produtos do mês",
      items: (template?.items ?? []).map(({ id, name, category, brand, alternativeBrand, quantity, price }) => ({ id, name, category, brand: brand ?? undefined, alternativeBrand: alternativeBrand ?? undefined, quantity, price: Number(price) })),
    };
  }

  async saveTemplate(userId: string, input: TemplateInput) {
    checkLimit(input.items.length, maxItems);
    const name = normalizeName(input.name);
    const items = input.items.map((item, position) => ({
      name: normalizeName(item.name), category: normalizeName(item.category ?? defaultCategory),
      brand: item.brand ? normalizeName(item.brand) : null,
      alternativeBrand: item.alternativeBrand ? normalizeName(item.alternativeBrand) : null,
      quantity: item.quantity, price: item.price, position,
      ...(item.id ? { id: item.id } : {}),
    }));

    if (new Set(input.items.filter((item) => item.id).map((item) => item.id)).size !== input.items.filter((item) => item.id).length)
      throw new AppError(400, "VALIDATION_ERROR", "Produtos repetidos no modelo.");

    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const template = await tx.monthlyTemplate.upsert({ where: { userId }, create: { userId, name }, update: { name } });
      const foreign = await tx.monthlyTemplateItem.count({ where: { id: { in: items.flatMap((item) => item.id ? [item.id] : []) }, templateId: { not: template.id } } });

      if (foreign) throw notFound();
      await tx.monthlyTemplateItem.deleteMany({ where: { templateId: template.id } });
      await tx.monthlyTemplateItem.createMany({ data: items.map((item) => ({ ...item, templateId: template.id })) });
      await registerLabels(tx, userId, items, this.limits);

      return new PlanningService(tx as PrismaClient).template(userId);
    });
  }
}
