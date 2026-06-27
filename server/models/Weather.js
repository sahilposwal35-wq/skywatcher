const mongoose = require("mongoose");

const weatherSnapshotSchema = new mongoose.Schema(
  {
    city: { type: String, required: true, index: true },
    country: { type: String, required: true },
    coord: {
      lat: Number,
      lon: Number,
    },
    temp: { type: Number, required: true },        // Celsius
    feels_like: Number,
    temp_min: Number,
    temp_max: Number,
    humidity: { type: Number, required: true }, // %
    pressure: Number,   // hPa
    wind_speed: Number,  // m/s
    wind_deg: Number,
    visibility: Number,          // metres
    clouds: Number,    // %
    weather_main: String,        // Rain, Clear, etc.
    weather_description: String,
    weather_icon: String,
    uv_index: Number,
    sunrise: Date,
    sunset: Date,
    fetched_at: { type: Date, default: Date.now},
  },
  { timestamps: true }
);

// TTL: Auto delete snapshots older than 7 days
weatherSnapshotSchema.index({ fetched_at: 1 }, { expireAfterSeconds: 604800 });

const alertSchema = new mongoose.Schema(
  {
    city: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ["anomaly", "extreme", "trend", "info"],
      default: "info",
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "low",
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    ai_insight: String,
    acknowledged: { type: Boolean, default: false },
    triggered_at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
const savedCitySchema = new mongoose.Schema(
  {
    city: { type: String, required: true, unique: true },
    country: String,
    coord: { lat: Number, lon: Number },
    added_at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
const WeatherSnapshot = mongoose.model("WeatherSnapshot", weatherSnapshotSchema);
const Alert = mongoose.model("Alert", alertSchema);
const SavedCity = mongoose.model("SavedCity", savedCitySchema);

module.exports = { WeatherSnapshot, Alert, SavedCity };
