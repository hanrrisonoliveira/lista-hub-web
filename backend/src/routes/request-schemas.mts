import { listTypes } from "../services/list-types.mjs";

export const name = { type: "string", minLength: 1, maxLength: 80 };
export const listType = { type: "string", enum: [...listTypes] };
// Optional list type filter; without it, routes keep answering for market lists.
export const typeQuery = { type: "object", properties: { type: listType } };
export const money = { type: "number", minimum: 0, maximum: 9999999999.99, multipleOf: 0.01 };
export const productProperties = {
  name,
  category: name,
  brand: { anyOf: [name, { type: "null" }] },
  alternativeBrand: { anyOf: [name, { type: "null" }] },
  note: { anyOf: [{ type: "string", maxLength: 80 }, { type: "null" }] },
  quantity: { type: "integer", minimum: 1, maximum: 999 },
  price: money,
};
