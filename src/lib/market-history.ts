import { supportedCoins } from "@/lib/market";

export type PortfolioChartPeriod = "24H" | "7D" | "30D" | "1Y";
export type HistoricalPricePoint = { timestamp: number; price: number };
const daysForPeriod: Record<PortfolioChartPeriod, number> = { "24H": 1, "7D": 7, "30D": 30, "1Y": 365 };
const cacheForPeriod: Record<PortfolioChartPeriod, number> = { "24H": 60, "7D": 300, "30D": 900, "1Y": 3600 };
const proKey = process.env.COINGECKO_PRO_API_KEY;
const demoKey = process.env.COINGECKO_API_KEY || process.env.COINGECKO_DEMO_API_KEY;
const apiBase = proKey ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";

async function coinGecko(path: string, revalidate: number): Promise<unknown> {
  const response = await fetch(`${apiBase}${path}`, {
    headers: {
      Accept: "application/json",
      ...(proKey ? { "x-cg-pro-api-key": proKey } : demoKey ? { "x-cg-demo-api-key": demoKey } : {}),
    },
    next: { revalidate },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`CoinGecko returned ${response.status}`);
  return response.json();
}

function safeNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function supportedCoin(symbol: string) {
  return supportedCoins.find(coin => coin.symbol === symbol.toUpperCase());
}

export async function getCoinSparklines(symbols: string[], period: "24H" | "7D"): Promise<Map<string, HistoricalPricePoint[]>> {
  const coins = symbols.map(supportedCoin);
  if (coins.some(coin => !coin)) throw new Error("Unsupported portfolio asset.");
  const query = new URLSearchParams({
    vs_currency: "usd",
    ids: coins.map(coin => coin!.id).join(","),
    order: "market_cap_desc",
    per_page: "1",
    page: "1",
    sparkline: "true",
  });
  const raw = await coinGecko(`/coins/markets?${query}`, 60);
  if (!Array.isArray(raw)) throw new Error("Market snapshot is unavailable.");
  const assets = new Map(raw.flatMap(item => item && typeof item === "object" && typeof (item as { id?: unknown }).id === "string"
    ? [[(item as { id: string }).id, item as Record<string, unknown>] as const]
    : []));
  const count = period === "24H" ? 25 : 168;
  const interval = period === "24H" ? 60 * 60 * 1000 : 60 * 60 * 1000;
  return new Map(coins.map(coin => {
    const asset = assets.get(coin!.id);
    const sparkline = asset?.sparkline_in_7d as { price?: unknown } | null | undefined;
    const prices = Array.isArray(sparkline?.price)
      ? sparkline.price.flatMap((price): number[] => { const value = safeNumber(price); return value !== null && value > 0 ? [value] : []; })
      : [];
    const selected = prices.slice(-count);
    const updatedAt = typeof asset?.last_updated === "string" ? Date.parse(asset.last_updated) : Date.now();
    if (selected.length < 2 || !Number.isFinite(updatedAt)) throw new Error("Not enough historical market data.");
    return [coin!.symbol, selected.map((price, index) => ({ timestamp: updatedAt - (selected.length - 1 - index) * interval, price }))];
  }));
}

export async function getCoinHistory(symbol: string, period: "30D" | "1Y"): Promise<HistoricalPricePoint[]> {
  const coin = supportedCoin(symbol);
  if (!coin) throw new Error("Unsupported portfolio asset.");
  const query = new URLSearchParams({ vs_currency: "usd", days: String(daysForPeriod[period]) });
  const raw = await coinGecko(`/coins/${coin.id}/market_chart?${query}`, cacheForPeriod[period]);
  const prices = raw && typeof raw === "object" ? (raw as { prices?: unknown }).prices : null;
  if (!Array.isArray(prices)) throw new Error("Historical prices are unavailable.");
  const points = prices.flatMap((entry): HistoricalPricePoint[] => {
    if (!Array.isArray(entry) || entry.length < 2) return [];
    const timestamp = safeNumber(entry[0]);
    const price = safeNumber(entry[1]);
    return timestamp !== null && price !== null && price > 0 ? [{ timestamp, price }] : [];
  });
  if (points.length < 2) throw new Error("Not enough historical prices.");
  const step = Math.max(1, Math.ceil(points.length / 140));
  const sampled = points.filter((_, index) => index % step === 0);
  if (sampled.at(-1)?.timestamp !== points.at(-1)?.timestamp) sampled.push(points[points.length - 1]);
  return sampled;
}

export function nearestHistoricalPrice(points: HistoricalPricePoint[], timestamp: number) {
  let low = 0;
  let high = points.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (points[middle].timestamp < timestamp) low = middle + 1;
    else high = middle;
  }
  const previous = Math.max(0, low - 1);
  return Math.abs(points[low].timestamp - timestamp) < Math.abs(points[previous].timestamp - timestamp)
    ? points[low].price
    : points[previous].price;
}
