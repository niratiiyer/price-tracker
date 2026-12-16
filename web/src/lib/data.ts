import { cacheLife } from "next/cache";
import { parseAlerts, parsePrices, parseWatchlist } from "./parse";

// The hourly GitHub Action commits the CSVs to main, so the site reads them from there.
// That way new prices show up without redeploying the site.
const DATA_URL =
  process.env.DATA_BASE_URL ?? "https://raw.githubusercontent.com/niratiiyer/price-tracker/main";

async function getText(path: string, required: boolean): Promise<string> {
  const res = await fetch(`${DATA_URL}/${path}`);
  if (res.ok) return res.text();
  if (!required && res.status === 404) return "";
  throw new Error(`Couldn't load ${path}: HTTP ${res.status}`);
}

export async function getDashboardData() {
  "use cache";
  // Prices change hourly; re-fetch at most every 10 minutes.
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });

  const [watchlist, prices, alerts] = await Promise.all([
    getText("watchlist.csv", true),
    getText("data/prices.csv", false),
    getText("data/alerts.csv", false),
  ]);
  return {
    watchlist: parseWatchlist(watchlist),
    prices: parsePrices(prices),
    alerts: parseAlerts(alerts),
  };
}
