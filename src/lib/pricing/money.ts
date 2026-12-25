// Money arithmetic: whole cents, half a cent rounds up.
export const cents = (v: number) => Math.round(Number((v * 100).toFixed(6))) / 100;

/** The net price that leaves `margin` (share of the price) after costs and a commission of `fee` (share of the price). Null when no such price exists. */
export function priceForMargin(cost: number, margin: number, fee: number): number | null {
  const rest = 1 - margin - fee;
  return rest > 0 ? cents(cost / rest) : null;
}
export const priceWithMarkup = (cost: number, markup: number) => cents(cost * (1 + markup));

/** What is left of a net price after direct costs and the commission. */
export function contribution(net: number, cost: number, fee: number) {
  const commission = cents(net * fee);
  const left = cents(net - cost - commission);
  return { commission, left, share: net > 0 ? left / net : 0 };
}
