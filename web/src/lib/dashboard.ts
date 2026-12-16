import type { Alert, Coin, CoinRow, PriceCheck, Status } from "./types";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const time = (iso: string) => new Date(iso).getTime();

export function latestByCoin(prices: PriceCheck[]): Map<string, PriceCheck> {
  const latest = new Map<string, PriceCheck>();
  for (const p of prices) {
    const current = latest.get(p.coinId);
    if (!current || time(p.checkedAt) >= time(current.checkedAt)) latest.set(p.coinId, p);
  }
  return latest;
}

export function statusFor(coin: Coin, price: number): Status {
  if (coin.alertBelow !== null && price <= coin.alertBelow) return "below";
  if (coin.alertAbove !== null && price >= coin.alertAbove) return "above";
  return "within";
}

export function coinRows(watchlist: Coin[], prices: PriceCheck[]): CoinRow[] {
  const latest = latestByCoin(prices);
  return watchlist.flatMap((coin) => {
    const p = latest.get(coin.coinId);
    return p ? [{ coin, latest: p, status: statusFor(coin, p.price) }] : [];
  });
}

export function lastCheck(prices: PriceCheck[]): string | null {
  let best: string | null = null;
  for (const p of prices) if (best === null || time(p.checkedAt) > time(best)) best = p.checkedAt;
  return best;
}

export function countChecks(prices: PriceCheck[]): number {
  return new Set(prices.map((p) => p.checkedAt)).size;
}

export function movesInLastWeek(alerts: Alert[], asOf: string): number {
  const cutoff = time(asOf) - WEEK_MS;
  return alerts.filter((a) => a.kind === "move" && time(a.checkedAt) >= cutoff).length;
}

export function biggestMoves(prices: PriceCheck[], limit = 10): PriceCheck[] {
  return prices
    .filter((p) => p.changeSinceLastPct !== null)
    .sort((a, b) => Math.abs(b.changeSinceLastPct!) - Math.abs(a.changeSinceLastPct!))
    .slice(0, limit);
}

export function recentAlerts(alerts: Alert[], limit = 20): Alert[] {
  return [...alerts].sort((a, b) => time(b.checkedAt) - time(a.checkedAt)).slice(0, limit);
}

export function historyFor(prices: PriceCheck[], coinId: string): { t: number; price: number }[] {
  return prices
    .filter((p) => p.coinId === coinId)
    .map((p) => ({ t: time(p.checkedAt), price: p.price }))
    .sort((a, b) => a.t - b.t);
}
