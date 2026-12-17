const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const pricingDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function money(amount: string | number) {
  const value = Number(amount);
  if (value !== 0 && Math.abs(value) < 0.01) return value < 0 ? "−<$0.01" : "<$0.01";
  return currency.format(value);
}

export function percentage(amount: string) {
  return percent.format(Number(amount)) + "%";
}
