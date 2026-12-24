import express from "express";
import cors from "cors";
import incidentRoutes from "./routes/incidentRoutes.js";
import runbookRoutes from "./routes/runbookRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/incidents", incidentRoutes);
app.use("/api/runbooks", runbookRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;