import express from "express";
import dotenv from "dotenv";
import carrierRoutes from "./routes/carrier";
import loadsRoutes from "./routes/loads";
import callsRoutes from "./routes/calls";
import metricsRoutes from "./routes/metrics";
import cors from "cors";

dotenv.config();

const app = express();
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "x-api-key"],
  }),
);
app.use(express.json());

// Health check — Cloud Run needs this
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/api", carrierRoutes);
app.use("/api", loadsRoutes);
app.use("/api", callsRoutes);
app.use("/api/metrics", metricsRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 HappyRobot API running on port ${PORT}`);
});
