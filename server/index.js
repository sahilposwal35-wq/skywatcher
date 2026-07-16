require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const cron = require("node-cron");

const weatherRoutes = require("./routes/weather");
const { SavedCity, WeatherSnapshot } = require("./models/Weather");
const { fetchCurrentWeather } = require("./utils/weatherService");
const { analyseWeather } = require("./utils/aiService");

const app = express();
const server = http.createServer(app);

//Socket.IO 
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// Middleware
const cors = require("cors");

app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://skywatcher-five.vercel.app"
  ],
  credentials: true
}));
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

//Routes 
app.use("/api/weather", weatherRoutes);

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", uptime: process.uptime() })
);

//Socket.IO events 
io.on("connection", (socket) => {
  console.log(`[WS] Client connected: ${socket.id}`);
  // Client subscribes to a city's live feed
  socket.on("subscribe", (city) => {
    socket.join(`city:${city}`);
    console.log(`[WS] ${socket.id} subscribed to ${city}`);
  });
  socket.on("unsubscribe", (city) => {
    socket.leave(`city:${city}`);
  });

  socket.on("disconnect", () => {
    console.log(`[WS] Client disconnected: ${socket.id}`);
  });
});
//Real-time polling cron job 
// Runs every 5 minutes — fetches weather for all saved cities and broadcasts updates via WebSocket.
 async function pollSavedCities() {
  try {
    const cities = await SavedCity.find().lean();
    for (const city of cities) {
      try {
        const data = await fetchCurrentWeather(city.city);
        await WeatherSnapshot.create(data);

        // Only emit weather data — NO AI call here
        io.to(`city:${city.city}`).emit("weather:update", {
          city: city.city,
          data,
          timestamp: new Date().toISOString(),
        });
      } catch (cityErr) {
        console.error(`[Cron] Failed for ${city.city}:`, cityErr.message);
      }
    }
  } catch (err) {
    console.error("[Cron] Poll failed:", err.message);
  }
}

// Schedule every 5 minutes
cron.schedule("*/5 * * * *", pollSavedCities);

//MongoDB connection 

console.log(process.env.MONGODB_URI);
console.log(process.env.MONGODB_URI?.length);

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("[DB] Connected to MongoDB Atlas");
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`[Server] Running on http://localhost:${PORT}`);
      console.log(`[WS] WebSocket ready`);
    });
  })
  .catch((err) => {
    console.error("[DB] Connection failed:", err.message);
    process.exit(1);
  });
