import React, { useState, useRef, useEffect, useCallback } from "react";
import { Search, X, MapPin, Loader2 } from "lucide-react";
import { weatherAPI } from "../utils/api";
import { useWeather } from "../context/WeatherContext";

export default function CitySearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef(null);
  const inputRef = useRef(null);
  const { loadCity, addCity } = useWeather();

  const search = useCallback(async (q) => {
    if (q.length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const { data } = await weatherAPI.search(q);
      setResults(data);
      setOpen(true);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleChange = (e) => {
    const v = e.target.value;
    setQuery(v);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(v), 320);
  };

  const handleSelect = async (place) => {
    setQuery(place.display);
    setOpen(false);
    await loadCity(place.name);
    await addCity({ city: place.name, country: place.country, coord: { lat: place.lat, lon: place.lon } });
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setOpen(false);
    inputRef.current?.focus();
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest(".search-wrapper")) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="search-wrapper" style={{ position: "relative", width: "100%", maxWidth: 460 }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        background: "var(--sky-panel)",
        border: "1px solid var(--sky-border)",
        borderRadius: 10,
        padding: "10px 14px",
        transition: "border-color 0.2s",
      }}
        onFocus={() => results.length && setOpen(true)}
      >
        {searching
          ? <Loader2 size={16} color="var(--cyan)" style={{ animation: "spin 1s linear infinite", flexShrink: 0 }} />
          : <Search size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        }
        <input
          ref={inputRef}
          value={query}
          onChange={handleChange}
          placeholder="Search city…"
          style={{
            flex: 1,
            background: "none",
            border: "none",
            outline: "none",
            color: "var(--text-primary)",
            fontFamily: "var(--font-ui)",
            fontSize: "0.9rem",
          }}
          aria-label="Search for a city"
          aria-autocomplete="list"
          aria-expanded={open}
        />
        {query && (
          <button onClick={handleClear} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex" }}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {open && results.length > 0 && (
        <ul
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            background: "var(--sky-layer)",
            border: "1px solid var(--sky-border)",
            borderRadius: 10,
            overflow: "hidden",
            zIndex: 100,
            boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
            listStyle: "none",
          }}
        >
          {results.map((r, i) => (
            <li
              key={i}
              role="option"
              onClick={() => handleSelect(r)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "11px 16px",
                cursor: "pointer",
                borderBottom: i < results.length - 1 ? "1px solid var(--sky-border)" : "none",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = "var(--sky-panel)"}
              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
            >
              <MapPin size={13} color="var(--cyan)" />
              <span style={{ fontSize: "0.875rem" }}>{r.display}</span>
            </li>
          ))}
        </ul>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
