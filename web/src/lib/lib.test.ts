import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";
import { biggestMoves, coinRows, countChecks, latestByCoin, movesInLastWeek, statusFor } from "./dashboard";
import { money, pct } from "./format";
import { parseAlerts, parsePrices, parseWatchlist } from "./parse";
import type { Coin } from "./types";

describe("parseCsv", () => {
  it("handles quoted fields with commas and doubled quotes", () => {
    const rows = parseCsv('a,b,c\n1,"level $75,000.00","say ""hi"""\n');
    expect(rows).toEqual([{ a: "1", b: "level $75,000.00", c: 'say "hi"' }]);
  });

  it("handles CRLF line endings and blank trailing lines", () => {
    expect(parseCsv("a,b\r\n1,2\r\n\r\n")).toEqual([{ a: "1", b: "2" }]);
  });

  it("returns nothing for an empty file", () => {
    expect(parseCsv("")).toEqual([]);
  });
});

describe("parsing the tracker's files", () => {
  it("treats a blank alert level as no level", () => {
    const [coin] = parseWatchlist("coin_id,symbol,name,alert_below,alert_above\nbitcoin,BTC,Bitcoin,75000,\n");
    expect(coin).toEqual({ coinId: "bitcoin", symbol: "BTC", name: "Bitcoin", alertBelow: 75000, alertAbove: null });
  });

  it("keeps the first check of a coin, which has no change since last", () => {
    const [p] = parsePrices(
      "checked_at,coin_id,symbol,price,change_since_last_pct,change_24h_pct\n2026-10-25T21:44:20+00:00,bitcoin,BTC,80346.0,,0.023\n",
    );
    expect(p.changeSinceLastPct).toBeNull();
    expect(p.change24hPct).toBe(0.023);
  });

  it("skips alert rows with an unknown kind", () => {
    const alerts = parseAlerts(
      "checked_at,coin_id,symbol,kind,price,detail\nT,bitcoin,BTC,below,74000,\"level $75,000.00\"\nT,bitcoin,BTC,weird,1,x\n",
    );
    expect(alerts.map((a) => a.kind)).toEqual(["below"]);
    expect(alerts[0].detail).toBe("level $75,000.00");
  });
});

const btc: Coin = { coinId: "bitcoin", symbol: "BTC", name: "Bitcoin", alertBelow: 75000, alertAbove: 90000 };

const check = (checkedAt: string, coinId: string, price: number, changeSinceLastPct: number | null = null) => ({
  checkedAt, coinId, symbol: coinId.toUpperCase(), price, changeSinceLastPct, change24hPct: null,
});

describe("statusFor", () => {
  it("counts a price exactly on a level as crossing it", () => {
    expect(statusFor(btc, 75000)).toBe("below");
    expect(statusFor(btc, 90000)).toBe("above");
    expect(statusFor(btc, 80000)).toBe("within");
  });

  it("is within range when no levels are set", () => {
    expect(statusFor({ ...btc, alertBelow: null, alertAbove: null }, 1)).toBe("within");
  });
});

describe("dashboard summaries", () => {
  const prices = [
    check("2026-12-01T10:00:00+00:00", "bitcoin", 80000),
    check("2026-12-01T11:00:00+00:00", "bitcoin", 74000, -7.5),
    check("2026-12-01T10:00:00+00:00", "dogecoin", 0.08),
    check("2026-12-01T11:00:00+00:00", "dogecoin", 0.082, 2.5),
  ];

  it("uses the newest check per coin, regardless of row order", () => {
    expect(latestByCoin([...prices].reverse()).get("bitcoin")?.price).toBe(74000);
  });

  it("only lists watchlist coins that have a price", () => {
    const eth: Coin = { ...btc, coinId: "ethereum", symbol: "ETH", name: "Ethereum" };
    const rows = coinRows([btc, eth], prices);
    expect(rows.map((r) => [r.coin.coinId, r.status])).toEqual([["bitcoin", "below"]]);
  });

  it("counts distinct check times, not rows", () => {
    expect(countChecks(prices)).toBe(2);
  });

  it("ranks moves by size in either direction", () => {
    expect(biggestMoves(prices).map((p) => p.changeSinceLastPct)).toEqual([-7.5, 2.5]);
  });

  it("only counts move alerts from the last 7 days", () => {
    const alert = (checkedAt: string, kind: "move" | "below") =>
      ({ checkedAt, coinId: "bitcoin", symbol: "BTC", kind, price: 1, detail: "" });
    const alerts = [
      alert("2026-12-10T00:00:00+00:00", "move"),
      alert("2026-12-02T00:00:00+00:00", "move"),
      alert("2026-12-10T00:00:00+00:00", "below"),
    ];
    expect(movesInLastWeek(alerts, "2026-12-12T00:00:00+00:00")).toBe(1);
  });
});

describe("format", () => {
  it("matches the Python dashboard's money format", () => {
    expect(money(80346)).toBe("$80,346.00");
    expect(money(0.0757)).toBe("$0.0757");
    expect(money(0.068)).toBe("$0.068");
  });

  it("signs percentages", () => {
    expect(pct(3.14159)).toBe("+3.14%");
    expect(pct(-3.09)).toBe("-3.09%");
    expect(pct(null)).toBe("—");
  });
});
