import { Router, Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { apiKeyAuth } from "../middleware/apiKey.js";

const router = Router();

// Summary metrics — feeds the dashboard KPI cards and charts
router.get("/summary", apiKeyAuth, async (req: Request, res: Response) => {
  try {
    const [total, booked, outcomes, sentiments, avgRate, avgDuration, recentCalls] = await Promise.all([
      // Total calls
      prisma.calls.count(),

      // Booked calls
      prisma.calls.count({
        where: { outcome: "booked" },
      }),

      // Breakdown by outcome: booked, rejected, no_load, ineligible, abandoned
      prisma.calls.groupBy({
        by: ["outcome"],
        _count: true,
      }),

      // Breakdown by sentiment: positive, neutral, negative
      prisma.calls.groupBy({
        by: ["sentiment"],
        _count: true,
      }),

      // Average final agreed rate on booked calls only
      prisma.calls.aggregate({
        _avg: { final_agreed_rate: true },
        where: { outcome: "booked" },
      }),
      prisma.calls.aggregate({
        _avg: { call_duration_seconds: true },
      }),

      // Last 50 calls for the calls table in the dashboard
      prisma.calls.findMany({
        orderBy: { created_at: "desc" },
        take: 50,
      }),
    ]);

    res.json({
      totalCalls: total,
      bookedCalls: booked,
      conversionRate: total > 0 ? ((booked / total) * 100).toFixed(1) : "0",
      avgFinalRate: avgRate._avg.final_agreed_rate,
      outcomeBreakdown: outcomes,
      sentimentBreakdown: sentiments,
      recentCalls,
      avgCallDuration: avgDuration._avg.call_duration_seconds,
    });
  } catch (error) {
    console.error("metrics/summary error:", error);
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
});

export default router;
