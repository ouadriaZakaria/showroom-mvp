export function formatDZD(value: number | string | null | undefined, lang: "fr" | "ar" = "fr") {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat(lang === "ar" ? "ar-DZ" : "fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatDate(value: string | Date | null | undefined, lang: "fr" | "ar" = "fr") {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-DZ" : "fr-DZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

/** VAT-on-margin (used vehicles): tax base = sale_price - cost_price */
export const VAT_RATE = 0.19;

export function vatOnMargin(salePrice: number, costPrice: number) {
  const base = Math.max(0, Number(salePrice) - Number(costPrice));
  const vat = base * VAT_RATE;
  return { base, vat, totalHT: Number(salePrice) - vat, totalTTC: Number(salePrice) };
}
