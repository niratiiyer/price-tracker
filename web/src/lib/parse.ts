import { parseCsv } from "./csv";
import type { Alert, AlertKind, Coin, PriceCheck } from "./types";

function optionalNumber(value: string | undefined): number | null {
  const trimmed = (value ?? "").trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export function parseWatchlist(text: string): Coin[] {
  return parseCsv(text)
    .filter((r) => (r.coin_id ?? "").trim() !== "")
    .map((r) => ({
      coinId: r.coin_id.trim(),
      symbol: r.symbol.trim(),
      name: r.name.trim(),
      alertBelow: optionalNumber(r.alert_below),
      alertAbove: optionalNumber(r.alert_above),
    }));
}

export function parsePrices(text: string): PriceCheck[] {
  return parseCsv(text).flatMap((r) => {
    const price = optionalNumber(r.price);
    if (price === null) return [];
    return [{
      checkedAt: r.checked_at,
      coinId: r.coin_id,
      symbol: r.symbol,
      price,
      changeSinceLastPct: optionalNumber(r.change_since_last_pct),
      change24hPct: optionalNumber(r.change_24h_pct),
    }];
  });
}

const KINDS: AlertKind[] = ["below", "above", "move"];

export function parseAlerts(text: string): Alert[] {
  return parseCsv(text).flatMap((r) => {
    const price = optionalNumber(r.price);
    const kind = r.kind as AlertKind;
    if (price === null || !KINDS.includes(kind)) return [];
    return [{ checkedAt: r.checked_at, coinId: r.coin_id, symbol: r.symbol, kind, price, detail: r.detail }];
  });
}
