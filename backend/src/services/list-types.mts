import type { ListType } from "@prisma/client";
import type { ItemInput } from "./lists.service.mjs";
import { AppError } from "../middlewares/error-handler.mjs";

export type { ListType };
export const listTypes = ["MARKET", "SHOPPING", "CHECKLIST"] as const satisfies readonly ListType[];
export const defaultListType: ListType = "MARKET";

type Fields = Partial<ItemInput>;

// Checklists only track what is done: quantities, prices and brands do not apply.
export function itemForType<T extends Fields>(type: ListType, input: T): T {
  if (type !== "CHECKLIST") return input;
  const { purchasedQuantity, ...item } = input;

  return {
    ...item,
    quantity: 1,
    price: 0,
    brand: null,
    alternativeBrand: null,
    purchased: input.purchased ?? (purchasedQuantity === undefined ? undefined : purchasedQuantity > 0),
  } as unknown as T;
}

/** New items need a quantity and a price, except in checklists. */
export function newItemForType<T extends Fields>(type: ListType, input: T) {
  const item = itemForType(type, input);

  if (item.quantity === undefined || item.price === undefined)
    throw new AppError(400, "VALIDATION_ERROR", "Informe a quantidade e o preço do produto.");

  return item as T & { quantity: number; price: number };
}
