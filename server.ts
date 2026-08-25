import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "10mb" }));

  // Central calibration storage directory & file
  const DATA_DIR = path.join(process.cwd(), "server_data");
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const CALIBRATION_FILE = path.join(DATA_DIR, "calibration.json");

  // API 1: Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // API 2: Get central template calibration
  app.get("/api/calibration", (req, res) => {
    try {
      if (fs.existsSync(CALIBRATION_FILE)) {
        const data = fs.readFileSync(CALIBRATION_FILE, "utf-8");
        return res.json(JSON.parse(data));
      }
      return res.status(404).json({ message: "No custom calibration saved yet." });
    } catch (err: any) {
      console.error("Error reading calibration:", err);
      return res.status(500).json({ error: "Failed to read calibration" });
    }
  });

  // API 3: Save central template calibration
  app.post("/api/calibration", (req, res) => {
    try {
      const config = req.body;
      if (!config || !config.date || (!config.location && !config.cityCluster && !config.city) || !config.media) {
        return res.status(400).json({ error: "Invalid calibration format" });
      }
      fs.writeFileSync(CALIBRATION_FILE, JSON.stringify(config, null, 2), "utf-8");
      return res.json({ success: true, message: "Calibration saved centrally." });
    } catch (err: any) {
      console.error("Error writing calibration:", err);
      return res.status(500).json({ error: "Failed to write calibration" });
    }
  });

  // API 4: Reset central calibration to default
  app.post("/api/calibration/reset", (req, res) => {
    try {
      if (fs.existsSync(CALIBRATION_FILE)) {
        fs.unlinkSync(CALIBRATION_FILE);
      }
      return res.json({ success: true, message: "Reset to default factory calibration." });
    } catch (err: any) {
      console.error("Error resetting calibration:", err);
      return res.status(500).json({ error: "Failed to reset calibration" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
