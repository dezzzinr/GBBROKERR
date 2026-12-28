import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { botSubscriptions } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { getCoinHistory, getCoinSparklines, type HistoricalPricePoint, type PortfolioChartPeriod } from "@/lib/market-history";

export const dynamic = "force-dynamic";
const periods: PortfolioChartPeriod[] = ["24H", "7D", "30D", "1Y"];
const periodMs: Record<PortfolioChartPeriod, number> = { "24H": 86400000, "7D": 7 * 86400000, "30D": 30 * 86400000, "1Y": 365 * 86400000 };

export async function GET(request: NextRequest) {
  const periodParam = request.nextUrl.searchParams.get("period") ?? "7D";
  if (!periods.includes(periodParam as PortfolioChartPeriod)) {
    return NextResponse.json({ error: "Invalid chart period." }, { status: 400 });
  }
  if (request.nextUrl.searchParams.get("mode") !== "portfolio") {
    return NextResponse.json({ error: "Portfolio chart mode is required." }, { status: 400 });
  }
  const period = periodParam as PortfolioChartPeriod;
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to view your portfolio." }, { status: 401 });
    const [activeTradeRow] = await db.select({ amount: sql<string>`coalesce(sum(${botSubscriptions.amount}), 0)::text` }).from(botSubscriptions)
      .where(and(eq(botSubscriptions.userId, user.id), eq(botSubscriptions.capitalDebited, true)));
    const activeTradeValue = Number(activeTradeRow?.amount ?? 0);
    const now = Date.now();
    const start = now - periodMs[period];
    if (activeTradeValue <= 0) {
      return NextResponse.json({
        points: [{ timestamp: start, price: 0 }, { timestamp: now, price: 0 }],
        period,
        kind: "bitcoin-active-trade-estimate",
        activeTradeValue,
      }, { headers: { "Cache-Control": "no-store" } });
    }
    let btcPoints: HistoricalPricePoint[] | undefined;
    if (period === "24H" || period === "7D") {
      btcPoints = (await getCoinSparklines(["BTC"], period)).get("BTC");
    } else {
      btcPoints = await getCoinHistory("BTC", period);
    }
    if (!btcPoints || btcPoints.length < 2) throw new Error("Bitcoin history is unavailable.");
    const latestBtcPrice = btcPoints[btcPoints.length - 1].price;
    const points = btcPoints.map(({ timestamp, price }) => ({
      timestamp,
      price: activeTradeValue * price / latestBtcPrice,
    }));
    return NextResponse.json({ points, period, kind: "bitcoin-active-trade-estimate", activeTradeValue }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Portfolio chart unavailable:", error);
    return NextResponse.json({ error: "Historical portfolio values are temporarily unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
