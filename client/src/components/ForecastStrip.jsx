 import React from "react";
import { format } from "date-fns";
import { useWeather } from "../context/WeatherContext";

export default function ForecastStrip() {
  const { forecast } = useWeather();

  if (!forecast?.daily) return null;

  // Show all available days 
  const days = forecast.daily.slice(0);
  if (days.length === 0) return null;

  return (
    <div className="card" style={{ padding: "16px 18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <h3 style={{
          fontSize: "0.9rem", fontWeight: 600, color: "var(--text-secondary)",
          textTransform: "uppercase", letterSpacing: "0.04em", margin: 0,
        }}>
          {days.length}-Day Forecast
        </h3>
        <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
          WeatherAPI free · {days.length} days available
        </span>
      </div>

      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
        {days.map((day, i) => (
          <div key={i} style={{
            flex: "1 0 88px",
            background: "var(--sky-layer)",
            border: "1px solid var(--sky-border)",
            borderRadius: 10,
            padding: "14px 10px",
            textAlign: "center",
            minWidth: 0,
          }}>
            {/* Day label */}
            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 500, marginBottom: 6 }}>
              {i === 0 ? "Today" : format(new Date(day.dt * 1000), "EEE")}
            </div>

            {/* Icon */}
            {day.weather[0].icon ? (
              <img
                src={
                  day.weather[0].icon.startsWith("http")
                    ? day.weather[0].icon
                    : `https:${day.weather[0].icon}`
                }
                alt={day.weather[0].description}
                width={36}
                height={36}
                style={{ margin: "0 auto 4px", display: "block" }}
              />
            ) : (
              <div style={{ fontSize: "2rem", marginBottom: 4 }}>🌡️</div>
            )}

            {/* Max temp */}
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.95rem", color: "var(--cyan)", fontWeight: 600 }}>
              {Math.round(day.temp.max)}°
            </div>

            {/* Min temp */}
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 4 }}>
              {Math.round(day.temp.min)}°
            </div>

            {/* Rain chance */}
            {day.pop > 0.05 && (
              <div style={{ fontSize: "0.65rem", color: "var(--green)", fontFamily: "var(--font-mono)" }}>
                💧 {Math.round(day.pop * 100)}%
              </div>
            )}

            {/* Condition text */}
            <div style={{ fontSize: "0.6rem", color: "var(--text-muted)", marginTop: 4, lineHeight: 1.3 }}>
              {day.weather[0].description}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
