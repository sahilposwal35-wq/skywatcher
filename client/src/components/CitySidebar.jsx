import React from "react";
import { MapPin, Trash2, Plus } from "lucide-react";
import { useWeather } from "../context/WeatherContext";

export default function CitySidebar() {
  const { savedCities, activeCity, loadCity, removeCity } = useWeather();

  return (
    <aside style={{
      width: 220,
      flexShrink: 0,
      display: "flex",
      flexDirection: "column",
      gap: 6,
    }}>
      <div style={{
        fontSize: "0.72rem",
        fontWeight: 600,
        letterSpacing: "0.1em",
        color: "var(--text-muted)",
        textTransform: "uppercase",
        marginBottom: 10,
        paddingLeft: 4,
      }}>
        Monitored Cities
      </div>

      {savedCities.length === 0 && (
        <div style={{
          background: "var(--sky-panel)",
          border: "1px dashed var(--sky-border)",
          borderRadius: 10,
          padding: "18px 14px",
          textAlign: "center",
        }}>
          <Plus size={18} color="var(--sky-muted)" style={{ margin: "0 auto 8px" }} />
          <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", lineHeight: 1.5 }}>
            Search for a city to start monitoring
          </p>
        </div>
      )}

      {savedCities.map((c) => {
        const isActive = c.city === activeCity;
        return (
          <div
            key={c.city}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: isActive ? "var(--cyan-dim)" : "var(--sky-panel)",
              border: `1px solid ${isActive ? "rgba(0,212,255,0.3)" : "var(--sky-border)"}`,
              borderRadius: 9,
              padding: "10px 12px",
              cursor: "pointer",
              transition: "all 0.18s",
            }}
            onClick={() => loadCity(c.city)}
            onMouseEnter={(e) => !isActive && (e.currentTarget.style.background = "var(--sky-layer)")}
            onMouseLeave={(e) => !isActive && (e.currentTarget.style.background = "var(--sky-panel)")}
          >
            <MapPin size={12} color={isActive ? "var(--cyan)" : "var(--text-muted)"} style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: "0.85rem",
                fontWeight: isActive ? 600 : 400,
                color: isActive ? "var(--cyan)" : "var(--text-primary)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}>
                {c.city}
              </div>
              {c.country && (
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                  {c.country}
                </div>
              )}
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); removeCity(c.city); }}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--text-muted)",
                display: "flex",
                padding: 2,
                borderRadius: 4,
                transition: "color 0.15s",
              }}
              title="Remove city"
              onMouseEnter={(e) => e.currentTarget.style.color = "var(--red)"}
              onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-muted)"}
            >
              <Trash2 size={12} />
            </button>
          </div>
        );
      })}
    </aside>
  );
}
