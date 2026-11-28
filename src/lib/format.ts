const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-04" -> "4 Dec 2026". Parsed by hand so server and browser always agree. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** 9500000 -> "₹95,00,000" */
export function formatINR(amount: number): string {
  return inr.format(amount);
}

/** 9500000 -> "₹95 L", 32500000 -> "₹3.25 Cr" */
export function formatINRShort(amount: number): string {
  if (amount >= 10_000_000) return `₹${trim(amount / 10_000_000)} Cr`;
  if (amount >= 100_000) return `₹${trim(amount / 100_000)} L`;
  return formatINR(amount);
}

function trim(n: number): string {
  return Number(n.toFixed(2)).toString();
}
