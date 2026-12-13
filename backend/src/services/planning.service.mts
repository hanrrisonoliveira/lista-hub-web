import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.mjs";
import { itemNote, type ItemInput, type NewItemInput } from "./lists.service.mjs";
import { defaultListType, newItemForType, type ListType } from "./list-types.mjs";
import { checkCatalogLimits, checkLimit, defaultLimits, maxItems, type AccountLimits } from "./security-limits.mjs";

export const defaultCategory = "Sem categoria";
export const maxTemplates = 50;

export const normalizeName = (name: string) => {
  const value = name.trim().replace(/\s+/g, " ");

  if (!value || value.length > 80)
    throw new AppError(400, "VALIDATION_ERROR", "Informe um nome de até 80 caracteres.");

  return value;
};

const key = (name: string) => normalizeName(name).toLocaleLowerCase("pt-BR");

export async function registerLabels(tx: Prisma.TransactionClient, userId: string, type: ListType, items: Partial<ItemInput>[], limits: AccountLimits = defaultLimits) {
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

  if (categories.size) await tx.category.createMany({ data: [...categories].map(([key, name]) => ({ userId, type, key, name })), skipDuplicates: true });
  if (brands.size) await tx.brand.createMany({ data: [...brands].map(([key, name]) => ({ userId, key, name })), skipDuplicates: true });
  await checkCatalogLimits(tx, userId, limits);
}

type Catalog = "categories" | "brands";
export interface TemplateInput {
  name: string;
  items: (Omit<NewItemInput, "purchased" | "purchasedQuantity"> & { id?: string })[];
}
export interface NewTemplateInput {
  name: string;
  type?: ListType;
  items?: TemplateInput["items"];
}
const notFound = () => new AppError(404, "NOT_FOUND", "Cadastro não encontrado.");

async function readCatalog(db: Prisma.TransactionClient, userId: string, kind: Catalog, type: ListType) {
  // Brands are shared; product categories belong to one list type.
  const scope = kind === "categories" ? { type } : {};
  // Historical labels stay on completed lists without reappearing in the catalog.
  const [entries, items, recurring] = await Promise.all([
    kind === "categories" ? db.category.findMany({ where: { userId, type } }) : db.brand.findMany({ where: { userId } }),
    db.shoppingItem.findMany({ where: { list: { userId, completedAt: null, ...scope } }, select: { category: true, brand: true, alternativeBrand: true } }),
    db.monthlyTemplateItem.findMany({ where: { template: { userId, ...scope } }, select: { category: true, brand: true, alternativeBrand: true } }),
  ]);
  // Categorias com ordem no mercado vêm primeiro, nessa ordem; as demais seguem em ordem alfabética.
  const positioned = entries
    .flatMap((entry) => "position" in entry && typeof entry.position === "number" ? [{ name: entry.name, position: entry.position }] : [])
    .sort((a, b) => a.position - b.position);
  const names = [...positioned.map((entry) => entry.name), ...entries.map((entry) => entry.name), ...[...items, ...recurring].flatMap((item) => kind === "categories" ? [item.category] : [item.brand, item.alternativeBrand])];
  const unique = new Map<string, string>();

  if (kind === "categories") names.push(defaultCategory);
  for (const name of names) if (name && !unique.has(key(name))) unique.set(key(name), normalizeName(name));
  const values = [...unique.values()];

  return [
    ...values.slice(0, positioned.length),
    ...values.slice(positioned.length).sort((a, b) => a.localeCompare(b, "pt-BR")),
  ];
}

const templateInclude = { items: { orderBy: { position: "asc" as const } } };
const templateOrder = [{ createdAt: "asc" as const }, { id: "asc" as const }];

const presentTemplate = (template: Prisma.MonthlyTemplateGetPayload<{ include: typeof templateInclude }>) => ({
  id: template.id,
  name: template.name,
  type: template.type,
  items: template.items.map(({ id, name, category, brand, alternativeBrand, note, quantity, price }) => ({ id, name, category, brand: brand ?? undefined, alternativeBrand: alternativeBrand ?? undefined, note: note ?? undefined, quantity, price: Number(price) })),
});

function cleanTemplateItems(type: ListType, input: TemplateInput["items"]) {
  checkLimit(input.length, maxItems);
  const items = input.map((entry, position) => {
    const item = newItemForType(type, entry);

    return {
      name: normalizeName(item.name), category: normalizeName(item.category ?? defaultCategory),
      brand: item.brand ? normalizeName(item.brand) : null,
      alternativeBrand: item.alternativeBrand ? normalizeName(item.alternativeBrand) : null,
      note: itemNote(item.note),
      quantity: item.quantity, price: item.price, position,
      ...(item.id ? { id: item.id } : {}),
    };
  });
  const ids = items.flatMap((item) => item.id ? [item.id] : []);

  if (new Set(ids).size !== ids.length)
    throw new AppError(400, "VALIDATION_ERROR", "Produtos repetidos no modelo.");

  return { items, ids };
}

export class PlanningService {
  constructor(private readonly db: PrismaClient, private readonly limits: AccountLimits = defaultLimits) {}

  async catalog(userId: string, kind: Catalog, type: ListType = defaultListType) {
    return readCatalog(this.db, userId, kind, type);
  }

  async create(userId: string, kind: Catalog, raw: string, type: ListType = defaultListType) {
    const name = normalizeName(raw);
    const data = { userId, name, key: key(name) };

    // Idempotent registration also handles names inferred from existing items.
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      if (kind === "categories") await tx.category.upsert({ where: { userId_type_key: { userId, type, key: data.key } }, create: { ...data, type }, update: {} });
      else await tx.brand.upsert({ where: { userId_key: { userId, key: data.key } }, create: data, update: {} });
      await checkCatalogLimits(tx, userId, this.limits);
    });

    return this.catalog(userId, kind, type);
  }

  async change(userId: string, kind: Catalog, raw: string, replacement?: string, type: ListType = defaultListType) {
    const current = normalizeName(raw);
    const next = replacement === undefined ? undefined : normalizeName(replacement);

    if (kind === "categories" && key(current) === key(defaultCategory))
      throw new AppError(400, "FIXED_CATEGORY", "A categoria Sem categoria é fixa.");

    try {
      await this.db.$transaction(async (tx) => {
        // Serialize catalog/template changes for this account.
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
        const names = await readCatalog(tx, userId, kind, type);

        if (!names.some((name) => key(name) === key(current))) throw notFound();
        if (next && key(next) !== key(current) && names.some((name) => key(name) === key(next)))
          throw new AppError(409, "NAME_IN_USE", "Já existe um cadastro com esse nome.");
        const where = { userId, key: key(current) };

        if (kind === "categories") {
          const existing = await tx.category.findUnique({ where: { userId_type_key: { ...where, type } } });

          // Renomear mantém a posição da categoria na ordem do mercado.
          if (existing && next) await tx.category.update({ where: { id: existing.id }, data: { name: next, key: key(next) } });
          else if (existing) await tx.category.delete({ where: { id: existing.id } });
          else if (next) await tx.category.create({ data: { userId, type, name: next, key: key(next) } });
          const category = { equals: current, mode: "insensitive" as const };

          await tx.shoppingItem.updateMany({ where: { list: { userId, type, completedAt: null }, category }, data: { category: next ?? defaultCategory } });
          await tx.monthlyTemplateItem.updateMany({ where: { template: { userId, type }, category }, data: { category: next ?? defaultCategory } });
        } else {
          await tx.brand.deleteMany({ where });
          if (next) await tx.brand.create({ data: { userId, name: next, key: key(next) } });

          for (const field of ["brand", "alternativeBrand"] as const) {
            const match = { [field]: { equals: current, mode: "insensitive" as const } };

            await tx.shoppingItem.updateMany({ where: { list: { userId, completedAt: null }, ...match }, data: { [field]: next ?? null } });
            await tx.monthlyTemplateItem.updateMany({ where: { template: { userId }, ...match }, data: { [field]: next ?? null } });
          }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
        throw new AppError(409, "NAME_IN_USE", "Já existe um cadastro com esse nome.");
      throw error;
    }

    return this.catalog(userId, kind, type);
  }

  async orderCategories(userId: string, raw: string[], type: ListType = defaultListType) {
    const names = raw.map(normalizeName);

    if (new Set(names.map(key)).size !== names.length)
      throw new AppError(400, "VALIDATION_ERROR", "Categorias repetidas na ordem.");

    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const catalog = new Map((await readCatalog(tx, userId, "categories", type)).map((name) => [key(name), name]));

      if (names.some((name) => !catalog.has(key(name)))) throw notFound();
      await tx.category.updateMany({ where: { userId, type }, data: { position: null } });

      for (const [position, name] of names.entries()) {
        const stored = catalog.get(key(name))!;

        await tx.category.upsert({
          where: { userId_type_key: { userId, type, key: key(stored) } },
          create: { userId, type, name: stored, key: key(stored), position },
          update: { position },
        });
      }

      await checkCatalogLimits(tx, userId, this.limits);
    });

    return this.catalog(userId, "categories", type);
  }

  async templates(userId: string) {
    return (await this.db.monthlyTemplate.findMany({ where: { userId }, include: templateInclude, orderBy: templateOrder })).map(presentTemplate);
  }

  async createTemplate(userId: string, input: NewTemplateInput) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;

      return this.insertTemplate(tx, userId, input);
    });
  }

  async updateTemplate(userId: string, id: string, input: TemplateInput) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;

      return this.replaceTemplate(tx, userId, id, input);
    });
  }

  async removeTemplate(userId: string, id: string) {
    if (!(await this.db.monthlyTemplate.deleteMany({ where: { id, userId } })).count) throw notFound();
  }

  /** The oldest market template, the only one known by clients from before multiple templates. */
  async template(userId: string) {
    const template = await this.db.monthlyTemplate.findFirst({ where: { userId, type: defaultListType }, include: templateInclude, orderBy: templateOrder });

    return template ? presentTemplate(template) : { name: "Produtos do mês", items: [] };
  }

  async saveTemplate(userId: string, input: TemplateInput) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const current = await tx.monthlyTemplate.findFirst({ where: { userId, type: defaultListType }, select: { id: true }, orderBy: templateOrder });

      return current ? this.replaceTemplate(tx, userId, current.id, input) : this.insertTemplate(tx, userId, input);
    });
  }

  private async insertTemplate(tx: Prisma.TransactionClient, userId: string, input: NewTemplateInput) {
    const type = input.type ?? defaultListType;

    checkLimit(await tx.monthlyTemplate.count({ where: { userId } }) + 1, maxTemplates);
    const { id } = await tx.monthlyTemplate.create({ data: { userId, type, name: normalizeName(input.name) }, select: { id: true } });

    return this.replaceTemplate(tx, userId, id, { name: input.name, items: input.items ?? [] });
  }

  // Caller holds the User row lock.
  private async replaceTemplate(tx: Prisma.TransactionClient, userId: string, id: string, input: TemplateInput) {
    const template = await tx.monthlyTemplate.findFirst({ where: { id, userId }, select: { type: true } });

    if (!template) throw notFound();
    const name = normalizeName(input.name);
    const { items, ids } = cleanTemplateItems(template.type, input.items);

    if (await tx.monthlyTemplateItem.count({ where: { id: { in: ids }, templateId: { not: id } } })) throw notFound();
    await tx.monthlyTemplateItem.deleteMany({ where: { templateId: id } });
    await tx.monthlyTemplateItem.createMany({ data: items.map((item) => ({ ...item, templateId: id })) });
    await registerLabels(tx, userId, template.type, items, this.limits);

    return presentTemplate(await tx.monthlyTemplate.update({ where: { id }, data: { name }, include: templateInclude }));
  }
}
