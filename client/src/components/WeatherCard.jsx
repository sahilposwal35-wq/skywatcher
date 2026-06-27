import React from "react";
import { Droplets, Wind, Eye, Gauge, Thermometer, Sunrise } from "lucide-react";
import { format } from "date-fns";

// Weather condition  description → emojis
function getWeatherEmoji(main) {
  const map = {
    Clear: "☀️", Clouds: "☁️", Rain: "🌧️", Drizzle: "🌦️",
    Thunderstorm: "⛈️", Snow: "❄️", Mist: "🌫️", Fog: "🌫️",
    Haze: "🌁", Smoke: "🌫️", Dust: "🌪️", Sand: "🌪️",
    Ash: "🌋", Squall: "💨", Tornado: "🌪️",
  };
  return map[main] || "🌡️";
}

function windDirection(deg) {
  if (deg == null) return "—";
  const dirs = ["N","NE","E","SE","S","SW","W","NW"];
  return dirs[Math.round(deg / 45) % 8];
}

function safeFormat(dateVal, fmt) {
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "—";
    return format(d, fmt);
  } catch {
    return "—";
  }
}

function safe(val, unit = "", decimals = 0) {
  if (val == null || isNaN(val)) return "—";
  return decimals > 0 ? `${Number(val).toFixed(decimals)}${unit}` : `${Math.round(val)}${unit}`;
}

function StatPill({ icon, label, value }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", gap: 4,
      background: "var(--sky-layer)", border: "1px solid var(--sky-border)",
      borderRadius: 10, padding: "12px 14px",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-muted)", fontSize: "0.72rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
        {icon}{label}
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: "1rem", fontWeight: 500, color: "var(--text-primary)" }}>
        {value}
      </div>
    </div>
  );
}

export default function WeatherCard({ data, liveUpdated }) {
  if (!data) return null;

  // WeatherAPI gives full URL; OWM gave just a code like '10d'
  const iconUrl = data.weather_icon
    ? data.weather_icon.startsWith('http')
      ? data.weather_icon
      : `https://openweathermap.org/img/wn/${data.weather_icon}@2x.png`
    : null;

  const emoji = getWeatherEmoji(data.weather_main);

  // Visibility: OWM gives metres, show km; 0 means "not reported"
  const visDisplay = data.visibility > 0
    ? `${(data.visibility / 1000).toFixed(1)}km`
    : "N/A";

  return (
    <div className="card card-glow animate-fade-up" style={{ padding: "28px 24px" }}>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <h2 style={{ fontSize: "1.6rem", fontWeight: 600 }}>{data.city}</h2>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", background: "var(--sky-layer)", padding: "2px 8px", borderRadius: 20, border: "1px solid var(--sky-border)" }}>
              {data.country}
            </span>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginTop: 4, textTransform: "capitalize" }}>
            {data.weather_description}
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
          {liveUpdated && (
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.72rem", color: "var(--green)" }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--green)", animation: "pulse-live 2s ease-in-out infinite" }} />
              LIVE
            </div>
          )}
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: "var(--text-muted)" }}>
            {safeFormat(data.fetched_at || Date.now(), "HH:mm:ss")}
          </span>
        </div>
      </div>

      {/* Temperature hero */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 28 }}>
        {/* Icon with emoji fallback */}
        {iconUrl ? (
          <img
            src={iconUrl}
            alt={data.weather_description}
            width={64} height={64}
            style={{ filter: "drop-shadow(0 0 12px var(--cyan-glow))" }}
            onError={(e) => {
              e.target.style.display = "none";
              e.target.nextSibling.style.display = "block";
            }}
          />
        ) : null}
        <span style={{
          fontSize: "3.5rem", lineHeight: 1,
          display: iconUrl ? "none" : "block",
        }}>
          {emoji}
        </span>

        <div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "4rem", fontWeight: 700, lineHeight: 1, color: "var(--cyan)", letterSpacing: "-2px" }}>
            {safe(data.temp)}°
          </div>
          <div style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginTop: 4 }}>
            Feels like {safe(data.feels_like)}° &nbsp;·&nbsp; {safe(data.temp_min)}° / {safe(data.temp_max)}°
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 16 }}>
        <StatPill icon={<Droplets size={11} />}   label="Humidity"    value={safe(data.humidity, "%")} />
        <StatPill icon={<Wind size={11} />}        label="Wind"        value={`${safe(data.wind_speed)}m/s ${windDirection(data.wind_deg)}`} />
        <StatPill icon={<Eye size={11} />}         label="Visibility"  value={visDisplay} />
        <StatPill icon={<Gauge size={11} />}       label="Pressure"    value={safe(data.pressure, "hPa")} />
        <StatPill icon={<Thermometer size={11} />} label="Cloud Cover" value={safe(data.clouds, "%")} />
        <StatPill
          icon={<Sunrise size={11} />}
          label="Sun"
          value={`${safeFormat(data.sunrise, "HH:mm")} – ${safeFormat(data.sunset, "HH:mm")}`}
        />
      </div>
    </div>
  );
}
