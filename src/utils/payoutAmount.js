import { getCurrencySymbol } from "./currencyMap";

// `amount` on a withdrawal transaction is always CAD (the wallet ledger is
// CAD-canonical). `local_amount`/`local_currency` are what the seller/
// driver/rider actually typed in their own currency when requesting the
// withdrawal — that's what admin needs to know to pay them correctly.
// Requests made before this was tracked won't have these fields.
export function formatPayoutAmount(item) {
  if (item?.local_amount == null || !item?.local_currency) {
    return "N/A";
  }
  return `${getCurrencySymbol(item.local_currency)}${Number(item.local_amount).toFixed(2)} (${item.local_currency})`;
}
