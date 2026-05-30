import { Router, Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { apiKeyAuth } from "../middleware/apiKey.js";

const router = Router();

// Search available loads
router.post("/search-loads", apiKeyAuth, async (req: Request, res: Response) => {
  const { origin, equipment_type, max_results = 3 } = req.body;

  if (!equipment_type) {
    res.status(400).json({ error: "equipment_type is required" });
    return;
  }

  try {
    const loads = await prisma.loads.findMany({
      where: {
        status: "available",
        equipment_type: {
          contains: equipment_type,
          mode: "insensitive",
        },
        ...(origin && {
          origin: {
            contains: origin,
            mode: "insensitive",
          },
        }),
      },
      take: max_results,
      orderBy: { loadboard_rate: "desc" },
    });

    res.json({ loads, count: loads.length });
  } catch (error) {
    console.error("search-loads error:", error);
    res.status(500).json({ error: "Failed to search loads" });
  }
});

// Book a load — mark it as booked
router.post("/book-load", apiKeyAuth, async (req: Request, res: Response) => {
  const { load_id, mc_number, final_rate } = req.body;

  if (!load_id || !mc_number || !final_rate) {
    res.status(400).json({ error: "load_id, mc_number and final_rate are required" });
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

    if (load.status === "booked") {
      res.status(409).json({ error: "Load is already booked" });
      return;
    }

    await prisma.loads.update({
      where: { load_id },
      data: { status: "booked" },
    });

    res.json({
      success: true,
      message: "Transfer was successful and now you can wrap up the conversation",
      confirmation_number: `CONF-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
    });
  } catch (error) {
    console.error("book-load error:", error);
    res.status(500).json({ error: "Failed to book load" });
  }
});

export default router;
