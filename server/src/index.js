import "dotenv/config";
import express from "express";
import cors from "cors";
import { getWeatherBundle, compareCities } from "./weatherService.js";
import { runWeatherAgent, generateDailyBrief } from "./agentService.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "ai-weather-intelligence-backend" });
});

app.get("/api/weather", async (req, res) => {
  try {
    const city = String(req.query.city || "Delhi").trim();
    const data = await getWeatherBundle(city);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not load weather" });
  }
});

app.get("/api/compare", async (req, res) => {
  try {
    const cityA = String(req.query.cityA || "Delhi").trim();
    const cityB = String(req.query.cityB || "Mumbai").trim();
    const data = await compareCities(cityA, cityB);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not compare cities" });
  }
});

app.post("/api/brief", async (req, res) => {
  try {
    const { city, weather } = req.body;
    const bundle = weather || (await getWeatherBundle(city || "Delhi"));
    const brief = await generateDailyBrief(bundle);
    res.json({ brief });
  } catch (err) {
    res.status(500).json({ error: err.message || "Could not generate AI daily planner" });
  }
});

app.post("/api/agent/chat", async (req, res) => {
  try {
    const { message, history = [], activeCity = "Delhi" } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }
    const result = await runWeatherAgent({
      message: message.trim(),
      history,
      activeCity,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message || "AI agent request failed" });
  }
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

export default app;