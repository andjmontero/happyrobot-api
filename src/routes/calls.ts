import { Router, Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { apiKeyAuth } from "../middleware/apiKey.js";

const router = Router();

// ─────────────────────────────────────────────
// POST /evaluate-offer
router.post("/evaluate-offer", apiKeyAuth, async (req: Request, res: Response) => {
  const { load_id, offered_rate, history } = req.body;

  if (!load_id || offered_rate === undefined) {
    res.status(400).json({
      error: "load_id and offered_rate are required",
    });
    return;
  }

  try {
    const load = await prisma.loads.findUnique({ where: { load_id } });

    if (!load) {
      res.status(404).json({ error: "Load not found" });
      return;
    }

    const listRate = Number(load.loadboard_rate);
    const ceilingRate = Math.round(listRate * 1.15);
    const offeredRate = Number(offered_rate);
    const hist = typeof history === "string" ? JSON.parse(history) : Array.isArray(history) ? history : [];
    const round = hist.length + 1;

    // Never go below our last counter, never below list
    const lastCounter = hist.length > 0 ? Number(hist[hist.length - 1].our_counter) : listRate;

    // Target: current carrier offer capped at ceiling
    const target = Math.min(offeredRate, ceilingRate);

    // Each round moves 30% of the remaining gap from our last counter toward target
    const base = lastCounter;
    const gap = target - base;
    const raw = Math.round(base + gap * 0.3);

    // Hard rules: never below lastCounter, never below list, never above ceiling
    const counter = Math.min(Math.max(raw, lastCounter, listRate), ceilingRate);

    // Append this round to history
    hist.push({ carrier_offer: offeredRate, our_counter: counter });

    const isFinal = round >= 3;

    res.json({
      decision: "counter",
      counter_offer: counter,
      negotiation_round: round,
      is_final: isFinal,
      history: hist,
    });
  } catch (error) {
    console.error("evaluate-offer error:", error);
    res.status(500).json({ error: "Failed to evaluate offer" });
  }
});

// ─────────────────────────────────────────────
// POST /log-call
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
