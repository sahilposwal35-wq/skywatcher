const express = require("express");
const router  = express.Router();
const { WeatherSnapshot, Alert, SavedCity } = require("../models/Weather");
const { fetchCurrentWeather, fetchForecast, geocodeCity } = require("../utils/weatherService");
const { analyseWeather, chatWithWeather } = require("../utils/aiService");

router.get("/search", async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) return res.json([]);
    const results = await geocodeCity(q.trim());
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: "Geocoding failed", detail: err.message });
  }
});

router.get("/current/:city", async (req, res) => {
  try {
    const city = decodeURIComponent(req.params.city);
    const data = await fetchCurrentWeather(city);
    await WeatherSnapshot.create(data);
    res.json(data);
  } catch (err) {
    if (err.response?.status === 404) return res.status(404).json({ error: "City not found" });
    res.status(500).json({ error: "Weather fetch failed", detail: err.message });
  }
});

router.get("/forecast", async (req, res) => {
  try {
    const { lat, lon } = req.query;
    if (!lat || !lon) return res.status(400).json({ error: "lat and lon required" });
    const data = await fetchForecast(parseFloat(lat), parseFloat(lon));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Forecast fetch failed", detail: err.message });
  }
});

router.get("/history/:city", async (req, res) => {
  try {
    const city = decodeURIComponent(req.params.city);
    const snapshots = await WeatherSnapshot.find({ city })
      .sort({ fetched_at: -1 }).limit(48).lean();
    res.json(snapshots.reverse());
  } catch (err) {
    res.status(500).json({ error: "History fetch failed", detail: err.message });
  }
});

router.post("/analyse", async (req, res) => {
  try {
    const { city } = req.body;
    if (!city) return res.status(400).json({ error: "city required" });
    const current = await fetchCurrentWeather(city);
    const history = await WeatherSnapshot.find({ city })
      .sort({ fetched_at: -1 }).limit(12).lean();
    const analysis = await analyseWeather(current, history);
    if (analysis.alerts?.length) {
      await Alert.insertMany(analysis.alerts.map(a => ({
        city, type: a.type, severity: a.severity,
        title: a.title, message: a.message, ai_insight: analysis.summary,
      })));
    }
    res.json({ current, analysis });
  } catch (err) {
    res.status(500).json({ error: "AI analysis failed", detail: err.message });
  }
});

router.post("/chat", async (req, res) => {
  try {
    const { city, question, currentWeather, forecast } = req.body;
    if (!city || !question) return res.status(400).json({ error: "city and question required" });

    let current = currentWeather;
    if (!current) current = await fetchCurrentWeather(city);

    const history = await WeatherSnapshot.find({ city })
      .sort({ fetched_at: -1 }).limit(6).lean();

    // Pass forecast (answer up to next 2  days)
    const answer = await chatWithWeather(question, current, history, forecast);
    res.json({ answer, city });
  } catch (err) {
    console.error("[Chat] Error:", err.message);
    res.status(500).json({ error: "Chat failed", detail: err.message });
  }
});

router.get("/alerts/:city", async (req, res) => {
  try {
    const city = decodeURIComponent(req.params.city);
    const alerts = await Alert.find({ city }).sort({ triggered_at: -1 }).limit(20).lean();
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: "Alerts fetch failed" });
  }
});

router.patch("/alerts/:id/acknowledge", async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(req.params.id, { acknowledged: true }, { new: true });
    if (!alert) return res.status(404).json({ error: "Alert not found" });
    res.json(alert);
  } catch (err) {
    res.status(500).json({ error: "Acknowledge failed" });
  }
});

router.get("/cities", async (req, res) => {
  try {
    const cities = await SavedCity.find().sort({ added_at: -1 }).lean();
    res.json(cities);
  } catch (err) {
    res.status(500).json({ error: "Cities fetch failed" });
  }
});

router.post("/cities", async (req, res) => {
  try {
    const { city, country, coord } = req.body;
    if (!city) return res.status(400).json({ error: "city required" });
    const saved = await SavedCity.findOneAndUpdate(
      { city }, { city, country, coord }, { upsert: true, new: true }
    );
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: "Save city failed" });
  }
});

router.delete("/cities/:city", async (req, res) => {
  try {
    const city = decodeURIComponent(req.params.city);
    await SavedCity.deleteOne({ city });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Delete city failed" });
  }
});

module.exports = router;
