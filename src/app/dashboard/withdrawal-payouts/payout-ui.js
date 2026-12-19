export const METHODS = { ORANGE_MONEY: "Orange Money", MTN_MOMO: "MTN Mobile Money" };
export const button = "rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50";
export const primary = "rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50";
export const input = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:opacity-50";
export const cell = "px-3 py-3.5";
export const panel = "rounded-xl border border-slate-200/80 bg-white shadow-sm";

export function formatMoney(amount, lang) {
  return `${Number(amount).toLocaleString(lang, { maximumFractionDigits: 2 })} FCFA`;
}

export function phoneLabel(phone) {
  return phone ? "+237 " + phone.replace(/^(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3") : "";
}
