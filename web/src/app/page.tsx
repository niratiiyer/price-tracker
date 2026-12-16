import PriceChart, { type ChartCoin } from "@/components/PriceChart";
import { getDashboardData } from "@/lib/data";
import {
  biggestMoves,
  coinRows,
  countChecks,
  historyFor,
  lastCheck,
  movesInLastWeek,
  recentAlerts,
} from "@/lib/dashboard";
import { money, pct, when } from "@/lib/format";
import type { AlertKind, Status } from "@/lib/types";
import styles from "./page.module.css";

const MOVE_THRESHOLD_PCT = Number(process.env.MOVE_THRESHOLD_PCT ?? 3);

const STATUS_LABEL: Record<Status, string> = {
  below: "Below your level",
  above: "Above your level",
  within: "Within range",
};

const ALERT_LABEL: Record<AlertKind, string> = {
  below: "Fell below level",
  above: "Rose above level",
  move: "Unusual move",
};

function Change({ value }: { value: number | null }) {
  const cls = value === null || value === 0 ? "" : value > 0 ? styles.up : styles.down;
  return <span className={cls}>{pct(value)}</span>;
}

export default async function Home() {
  const { watchlist, prices, alerts } = await getDashboardData();
  const latestAt = lastCheck(prices);

  return (
    <main className={styles.main}>
      <header>
        <h1>Crypto Market Monitor</h1>
        <p className={styles.caption}>
          Prices from CoinGecko, checked automatically every hour. Alerts fire when a price crosses one of your levels
          or moves more than {MOVE_THRESHOLD_PCT}% between two checks.
        </p>
      </header>

      {latestAt === null ? (
        <p className={styles.card}>No prices recorded yet. The first automatic check will fill this in.</p>
      ) : (
        <>
          <section className={styles.metrics}>
            <Metric label="Coins watched" value={String(watchlist.length)} />
            <Metric label="Price checks recorded" value={countChecks(prices).toLocaleString("en-US")} />
            <Metric label="Unusual moves flagged (7 days)" value={String(movesInLastWeek(alerts, latestAt))} />
            <Metric label="Last checked" value={when(latestAt)} />
          </section>

          <section className={styles.card}>
            <div className={styles.scroll}>
              <table>
                <thead>
                  <tr>
                    <th>Coin</th>
                    <th className={styles.num}>Price</th>
                    <th className={styles.num}>Since last check</th>
                    <th className={styles.num}>24h</th>
                    <th className={styles.num}>Alert below</th>
                    <th className={styles.num}>Alert above</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {coinRows(watchlist, prices).map(({ coin, latest, status }) => (
                    <tr key={coin.coinId}>
                      <td>{coin.name} <span className={styles.muted}>{coin.symbol}</span></td>
                      <td className={styles.num}>{money(latest.price)}</td>
                      <td className={styles.num}><Change value={latest.changeSinceLastPct} /></td>
                      <td className={styles.num}><Change value={latest.change24hPct} /></td>
                      <td className={styles.num}>{coin.alertBelow !== null ? money(coin.alertBelow) : ""}</td>
                      <td className={styles.num}>{coin.alertAbove !== null ? money(coin.alertAbove) : ""}</td>
                      <td><span className={`${styles.badge} ${styles[status]}`}>{STATUS_LABEL[status]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.card}>
            <h2>Price history</h2>
            <PriceChart
              coins={watchlist.map<ChartCoin>((c) => ({
                coinId: c.coinId,
                label: `${c.name} (${c.symbol})`,
                alertBelow: c.alertBelow,
                alertAbove: c.alertAbove,
                history: historyFor(prices, c.coinId),
              }))}
            />
          </section>

          <div className={styles.columns}>
            <section className={styles.card}>
              <h2>Biggest moves between checks</h2>
              <div className={styles.scroll}>
                <table>
                  <thead>
                    <tr><th>When</th><th>Coin</th><th className={styles.num}>Move</th><th className={styles.num}>Price after</th></tr>
                  </thead>
                  <tbody>
                    {biggestMoves(prices).map((p) => (
                      <tr key={`${p.checkedAt}-${p.coinId}`}>
                        <td>{when(p.checkedAt)}</td>
                        <td>{p.symbol}</td>
                        <td className={styles.num}><Change value={p.changeSinceLastPct} /></td>
                        <td className={styles.num}>{money(p.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className={styles.card}>
              <h2>Alert log</h2>
              {alerts.length === 0 ? (
                <p className={styles.muted}>No alerts yet.</p>
              ) : (
                <div className={styles.scroll}>
                  <table>
                    <thead>
                      <tr><th>When</th><th>Coin</th><th>Alert</th><th className={styles.num}>Price</th><th>Detail</th></tr>
                    </thead>
                    <tbody>
                      {recentAlerts(alerts).map((a, i) => (
                        <tr key={`${a.checkedAt}-${a.coinId}-${i}`}>
                          <td>{when(a.checkedAt)}</td>
                          <td>{a.symbol}</td>
                          <td>{ALERT_LABEL[a.kind]}</td>
                          <td className={styles.num}>{money(a.price)}</td>
                          <td className={styles.muted}>{a.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <footer className={styles.footer}>
        To add coins or change alert levels, edit <code>watchlist.csv</code> in the{" "}
        <a href="https://github.com/niratiiyer/price-tracker">repo</a>. Format:{" "}
        <code>coin_id,symbol,name,alert_below,alert_above</code>
      </footer>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.metric}>
      <div className={styles.muted}>{label}</div>
      <div className={styles.metricValue}>{value}</div>
    </div>
  );
}
