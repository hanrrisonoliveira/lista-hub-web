interface PurchaseState {
  quantity: number;
  purchased: boolean;
  purchasedQuantity: number;
}

export function purchaseState(
  input: Partial<PurchaseState>,
  current?: PurchaseState,
) {
  const quantity = input.quantity ?? current?.quantity ?? 1;
  const purchasedQuantity = input.purchasedQuantity ?? (
    input.purchased !== undefined
      ? input.purchased ? quantity : 0
      : current?.purchasedQuantity ?? 0
  );

  return { purchasedQuantity, purchased: purchasedQuantity >= quantity };
}
