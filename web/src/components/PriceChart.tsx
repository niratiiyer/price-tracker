"use client";

import { useState } from "react";
import { money, when } from "@/lib/format";
import styles from "./PriceChart.module.css";

export type ChartCoin = {
  coinId: string;
  label: string;
  alertBelow: number | null;
  alertAbove: number | null;
  history: { t: number; price: number }[];
};

const W = 800;
const H = 320;
const PAD = { top: 16, right: 16, bottom: 28, left: 80 };

export default function PriceChart({ coins }: { coins: ChartCoin[] }) {
  const [coinId, setCoinId] = useState(coins[0]?.coinId);
  const [hover, setHover] = useState<number | null>(null);
  const coin = coins.find((c) => c.coinId === coinId) ?? coins[0];
  if (!coin) return null;

  const points = coin.history;
  const levels = [
    { label: "Alert below", value: coin.alertBelow, className: styles.below },
    { label: "Alert above", value: coin.alertAbove, className: styles.above },
  ].filter((l): l is { label: string; value: number; className: string } => l.value !== null);

  // Y range covers the prices and the alert levels, with a little headroom.
  const values = [...points.map((p) => p.price), ...levels.map((l) => l.value)];
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const pad = (hi - lo) * 0.05 || hi * 0.01 || 1;
  lo -= pad;
  hi += pad;
  const t0 = points[0]?.t ?? 0;
  const t1 = points.at(-1)?.t ?? 1;

  const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0 || 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.price).toFixed(1)}`).join("");
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + f * (hi - lo));

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    if (points.length === 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(x(points[i].t) - px) < Math.abs(x(points[best].t) - px)) best = i;
    }
    setHover(best);
  }

  const h = hover !== null ? points[hover] : null;

  return (
    <div>
      <label className={styles.picker}>
        Coin{" "}
        <select value={coin.coinId} onChange={(e) => { setCoinId(e.target.value); setHover(null); }}>
          {coins.map((c) => (
            <option key={c.coinId} value={c.coinId}>{c.label}</option>
          ))}
        </select>
      </label>

      {points.length < 2 ? (
        <p className={styles.empty}>Needs at least two checks.</p>
      ) : (
        <div className={styles.wrap}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className={styles.chart}
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
            role="img"
            aria-label={`${coin.label} price history`}
          >
            {ticks.map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className={styles.grid} />
                <text x={PAD.left - 8} y={y(v)} className={styles.tick} textAnchor="end" dominantBaseline="middle">
                  {money(v)}
                </text>
              </g>
            ))}
            <text x={PAD.left} y={H - 8} className={styles.tick}>{when(t0)}</text>
            <text x={W - PAD.right} y={H - 8} className={styles.tick} textAnchor="end">{when(t1)}</text>

            {levels.map((l) => (
              <line key={l.label} x1={PAD.left} x2={W - PAD.right} y1={y(l.value)} y2={y(l.value)} className={l.className} />
            ))}
            <path d={path} className={styles.line} />

            {h && (
              <g>
                <line x1={x(h.t)} x2={x(h.t)} y1={PAD.top} y2={H - PAD.bottom} className={styles.cursor} />
                <circle cx={x(h.t)} cy={y(h.price)} r={4} className={styles.dot} />
              </g>
            )}
          </svg>
          {h && (
            <div className={styles.tooltip}>
              <strong>{money(h.price)}</strong> · {when(h.t)}
            </div>
          )}
          <div className={styles.legend}>
            {levels.map((l) => (
              <span key={l.label}><i className={l.className} /> {l.label} {money(l.value)}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
