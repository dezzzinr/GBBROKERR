"use client";

import { useId, useState, type MouseEvent } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, Eye, EyeOff, RefreshCw } from "lucide-react";
import { formatCompactMoney, formatMarketPrice, formatMoney } from "@/lib/currency";

export type ChartPeriod = "24H" | "7D" | "30D" | "1Y";
export type ChartPoint = { timestamp: number; price: number };

type Props = {
  points: ChartPoint[];
  period: ChartPeriod;
  status: "loading" | "ready" | "error";
  currency: string;
  rate: number;
  hideBalance: boolean;
  onToggleBalance: () => void;
  onPeriodChange: (period: ChartPeriod) => void;
  onRetry: () => void;
};

function timeLabel(timestamp: number, period: ChartPeriod) {
  const date = new Date(timestamp);
  if (period === "24H") return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (period === "1Y") return date.toLocaleDateString(undefined, { month: "short", year: "numeric" });
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function PerformanceChart({ points, period, status, currency, rate, hideBalance, onToggleBalance, onPeriodChange, onRetry }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const gradientId = useId().replaceAll(":", "");
  const money = (value: number) => formatMoney(value, currency, rate, 2);
  const marketPrice = (value: number) => formatMarketPrice(value, currency, rate);
  const axisPrice = (value: number) => value >= 1000 ? formatCompactMoney(value, currency, rate) : value <= 0 ? money(value) : marketPrice(value);
  if (status === "loading") return <section className="panel performance-panel"><div className="section-head"><div><h2>Portfolio performance</h2><p>Bitcoin value based on Active trade capital</p></div><PeriodButtons period={period} onChange={onPeriodChange}/></div><div className="live-chart-state chart-loading"><div className="chart-skeleton"/><span>Loading historical market data…</span></div></section>;
  if (status === "error" || points.length < 2) return <section className="panel performance-panel"><div className="section-head"><div><h2>Portfolio performance</h2><p>Bitcoin value based on Active trade capital</p></div><PeriodButtons period={period} onChange={onPeriodChange}/></div><div className="live-chart-state"><span className="chart-empty-icon"><Activity size={20}/></span><strong>Chart unavailable</strong><span>Historical prices could not be loaded right now.</span><button type="button" className="text-link" onClick={onRetry}><RefreshCw size={13}/> Retry</button></div></section>;

  const values = points.map(point => point.price);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.16 || Math.max(max * 0.025, 0.00001);
  const bottom = Math.max(0, min - pad);
  const top = max + pad;
  const W = 760;
  const H = 192;
  const y = (price: number) => H - ((price - bottom) / (top - bottom)) * H;
  const coords = points.map((point, index) => ({ x: (index / (points.length - 1)) * W, y: y(point.price) }));
  const polyline = coords.map(point => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(" ");
  const area = `M 0 ${H} L ${coords.map(point => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" L ")} L ${W} ${H} Z`;
  const positive = values.at(-1)! >= values[0];
  const stroke = positive ? "#fc6d26" : "#e86270";
  const active = hover === null ? null : coords[hover];
  const hovered = hover === null ? null : points[hover];
  const ticks = [0, 1, 2, 3].map(index => top - index / 3 * (top - bottom));
  const dateTicks = [0, .25, .5, .75, 1].map(fraction => points[Math.round(fraction * (points.length - 1))]);
  const move = (event: MouseEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    setHover(Math.round(fraction * (points.length - 1)));
  };
  const delta = values.at(-1)! - values[0];
  const percent = values[0] > 0 ? delta / values[0] * 100 : null;

  return <section className="panel performance-panel">
    <div className="section-head"><div><h2>Portfolio performance</h2><p>Bitcoin value based on Active trade capital</p></div><PeriodButtons period={period} onChange={onPeriodChange}/></div>
    <div className="performance-number"><strong>{hideBalance ? "••••••" : money(values.at(-1)!)}</strong>{percent !== null && <span className={delta >= 0 ? "up-tag" : "negative-tag"}>{delta >= 0 ? <ArrowUpRight size={14}/> : <ArrowDownRight size={14}/>} {percent >= 0 ? "+" : ""}{percent.toFixed(2)}%</span>}<button aria-label={hideBalance ? "Show balance" : "Hide balance"} className="eye-btn" onClick={onToggleBalance}>{hideBalance ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
    <div className="performance-sub">{percent === null ? "Based on your current holdings" : <><span className={delta >= 0 ? "positive-text" : "negative-text"}>{delta >= 0 ? "+" : "−"}{hideBalance ? "••••••" : money(Math.abs(delta))}</span> estimated over {period}</>}</div>
    <div className="live-chart">
      <div className="live-chart-values">{ticks.map((tick, index) => <span key={index}>{hideBalance ? "••••" : axisPrice(tick)}</span>)}</div>
      <div className="live-chart-body"><div className="live-chart-plot" onMouseMove={move} onMouseLeave={() => setHover(null)}>
        <div className="live-chart-grid">{ticks.map((_, index) => <span key={index}/>)}</div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="live-chart-svg" role="img" aria-label={`${period} estimated portfolio value, from ${money(values[0])} to ${money(values.at(-1)!)}`}>
          <defs><linearGradient id={`portfolio-gradient-${gradientId}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={stroke} stopOpacity=".2"/><stop offset="100%" stopColor={stroke} stopOpacity="0"/></linearGradient></defs>
          <path d={area} fill={`url(#portfolio-gradient-${gradientId})`}/>
          <polyline points={polyline} fill="none" stroke={stroke} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
          {active && <circle cx={active.x} cy={active.y} r="5" fill="#fff" stroke={stroke} strokeWidth="3" vectorEffect="non-scaling-stroke"/>}
        </svg>
        {active && hovered && <><span className="live-chart-guide" style={{ left: `${active.x / W * 100}%` }}/><div className="live-chart-tooltip" style={{ left: `${Math.min(84, Math.max(16, active.x / W * 100))}%` }}><strong>{hideBalance ? "••••••" : money(hovered.price)}</strong><span>{timeLabel(hovered.timestamp, period)}</span></div></>}
      </div><div className="live-chart-dates">{dateTicks.map((point, index) => <span key={index}>{timeLabel(point.timestamp, period)}</span>)}</div></div>
    </div>
    <div className="overview-chart-caption">Active trade capital is treated as BTC exposure and valued against historical Bitcoin prices. This is an estimate, not actual account history.</div>
  </section>;
}

function PeriodButtons({ period, onChange }: { period: ChartPeriod; onChange: (period: ChartPeriod) => void }) {
  return <div className="periods" aria-label={`Chart range: ${period}`}>
    {(["24H", "7D", "30D", "1Y"] as const).map(item => <button type="button" key={item} className={period === item ? "active" : ""} aria-pressed={period === item} onClick={() => onChange(item)}>{item}</button>)}
  </div>;
}
