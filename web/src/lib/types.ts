export type Coin = {
  coinId: string;
  symbol: string;
  name: string;
  alertBelow: number | null;
  alertAbove: number | null;
};

export type PriceCheck = {
  checkedAt: string; // ISO timestamp, UTC
  coinId: string;
  symbol: string;
  price: number;
  changeSinceLastPct: number | null;
  change24hPct: number | null;
};

export type AlertKind = "below" | "above" | "move";

export type Alert = {
  checkedAt: string;
  coinId: string;
  symbol: string;
  kind: AlertKind;
  price: number;
  detail: string;
};

export type Status = "below" | "above" | "within";

export type CoinRow = {
  coin: Coin;
  latest: PriceCheck;
  status: Status;
};
