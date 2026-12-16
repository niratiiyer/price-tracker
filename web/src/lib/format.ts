export const TZ = "America/New_York";

// Same rule as tracker/fmt.py: cents above $1, up to 5 decimals below.
export function money(price: number): string {
  if (price >= 1) {
    return "$" + price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return "$" + price.toFixed(5).replace(/0+$/, "").replace(/\.$/, "");
}

export function pct(change: number | null): string {
  if (change === null) return "—";
  return `${change > 0 ? "+" : ""}${change.toFixed(2)}%`;
}

const whenFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function when(iso: string | number): string {
  return whenFormat.format(new Date(iso));
}
