import { Router, Request, Response } from "express";
import axios from "axios";
import { apiKeyAuth } from "../middleware/apiKey.js";

const router = Router();

router.post("/verify-carrier", apiKeyAuth, async (req: Request, res: Response) => {
  const { mc_number } = req.body;

  if (!mc_number) {
    res.status(400).json({ error: "mc_number is required" });
    return;
  }

  try {
    const url = `https://mobile.fmcsa.dot.gov/qc/services/carriers/docket-number/${mc_number}/`;
    const response = await axios.get(url, {
      params: { webKey: process.env.FMCSA_API_KEY },
    });

    const carrier = response.data?.content?.[0]?.carrier;

    if (!carrier) {
      res.json({ eligible: false, reason: "Carrier not found" });
      return;
    }

    const eligible = carrier.allowedToOperate === "Y";

    res.json({
      eligible,
      carrier_name: carrier.legalName,
      dot_number: carrier.dotNumber,
      status: carrier.carrierOperation?.carrierOperationDesc,
      reason: !eligible ? "Carrier is not authorized to operate" : null,
    });
  } catch (error: any) {
    console.error("FMCSA error status:", error?.response?.status);
    console.error("FMCSA error data:", error?.response?.data);
    console.error("FMCSA full error:", error?.message);
    res.json({ eligible: false, reason: "FMCSA lookup failed" });
  }
});

export default router;
