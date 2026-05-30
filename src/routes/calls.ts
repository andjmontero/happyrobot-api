import { Router, Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { apiKeyAuth } from "../middleware/apiKey.js";

const router = Router();

// ─────────────────────────────────────────────
// POST /evaluate-offer
router.post("/evaluate-offer", apiKeyAuth, async (req: Request, res: Response) => {
  const { load_id, offered_rate, negotiation_round } = req.body;

  if (!load_id || offered_rate === undefined || negotiation_round === undefined) {
    res.status(400).json({
      error: "load_id, offered_rate and negotiation_round are required",
    });
    return;
  }

  try {
    const load = await prisma.loads.findUnique({
      where: { load_id },
    });

    if (!load) {
      res.status(404).json({ error: "Load not found" });
      return;
    }

    const listRate = Number(load.loadboard_rate);
    const ceilingRate = listRate * 1.15; // Never pay more than 15% above list
    const offeredRate = Number(offered_rate); // What the carrier is ASKING to be paid

    // ── Carrier is asking AT or BELOW list rate → instant accept ──
    if (offeredRate <= listRate) {
      res.json({
        decision: "accept",
        message: `Works for me — you're booked at $${offeredRate}!`,
      });
      return;
    }

    // ── Carrier is asking way above our ceiling → hard reject ──
    if (offeredRate > ceilingRate) {
      res.json({
        decision: "reject",
        counter_offer: Math.round(ceilingRate),
        message: `Can't go that high on this load. Best I can offer you is $${Math.round(ceilingRate)}.`,
      });
      return;
    }

    // ── Max negotiation rounds reached → final split, take it or leave it ──
    if (negotiation_round >= 3) {
      const finalOffer = Math.round((offeredRate + listRate) / 2);
      res.json({
        decision: "counter",
        counter_offer: finalOffer,
        message: `I've gone back and forth enough on this one. Final offer: $${finalOffer}. That's the best I can do.`,
      });
      return;
    }

    // ── Normal counter → split the difference, pulling carrier down toward list rate ──
    const counter = Math.round((offeredRate + listRate) / 2);
    res.json({
      decision: "counter",
      counter_offer: counter,
      message: `Best I can do right now is $${counter}. What do you say?`,
    });
  } catch (error) {
    console.error("evaluate-offer error:", error);
    res.status(500).json({ error: "Failed to evaluate offer" });
  }
});

// ─────────────────────────────────────────────
// POST /log-call
// Called by HappyRobot at the END of every call.
// Persists full call metadata + negotiation outcome to DB.
// ─────────────────────────────────────────────
router.post("/log-call", apiKeyAuth, async (req: Request, res: Response) => {
  const {
    call_id,
    mc_number,
    carrier_name,
    load_id,
    loadboard_rate,
    final_agreed_rate,
    num_negotiations,
    outcome,
    sentiment,
    call_duration_seconds,
    notes,
  } = req.body;

  if (!call_id || !load_id || !outcome || !sentiment) {
    res.status(400).json({
      error: "call_id, load_id, outcome and sentiment are required",
    });
    return;
  }

  try {
    const call = await prisma.calls.create({
      data: {
        call_id,
        mc_number: mc_number || null,
        carrier_name: carrier_name || null,
        load_id,

        loadboard_rate: loadboard_rate !== undefined ? Number(loadboard_rate) : null,
        final_agreed_rate: final_agreed_rate !== undefined ? Number(final_agreed_rate) : null,
        num_negotiations: num_negotiations !== undefined ? Number(num_negotiations) : 0,

        outcome,
        sentiment,

        call_duration_seconds: call_duration_seconds !== undefined && call_duration_seconds !== "" ? Number(call_duration_seconds) : 0,

        notes: notes || null,
      },
    });

    res.status(201).json({
      success: true,
      message: "Call logged successfully",
      id: call.id,
    });
  } catch (error) {
    console.error("log-call error:", error);
    res.status(500).json({ error: "Failed to log call" });
  }
});

export default router;
