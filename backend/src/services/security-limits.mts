import type { Prisma } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.mjs";

export const defaultLimits = { maxLists: 100, maxCategories: 200, maxBrands: 500 };
export type AccountLimits = typeof defaultLimits;
export const maxItems = 500;

export function checkLimit(count: number, maximum: number) {
  if (count > maximum)
    throw new AppError(409, "QUOTA_EXCEEDED", "Limite de cadastros atingido. Remova registros antes de adicionar novos.");
}

// Call inside the transaction holding the User row lock, including implicit labels.
export async function checkCatalogLimits(tx: Prisma.TransactionClient, userId: string, limits: AccountLimits) {
  checkLimit(await tx.category.count({ where: { userId } }), limits.maxCategories);
  checkLimit(await tx.brand.count({ where: { userId } }), limits.maxBrands);
}
