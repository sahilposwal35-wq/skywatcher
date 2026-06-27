import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { weatherAPI } from "../utils/api";

const WeatherContext = createContext(null);

export function WeatherProvider({ children }) {
  const [savedCities, setSavedCities] = useState([]);
  const [activeCity, setActiveCity] = useState(null);
  const [currentWeather, setCurrentWeather] = useState(null);
  const [history, setHistory] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [error, setError] = useState(null);

  // Load saved cities on mount
  useEffect(() => {
    weatherAPI.getCities().then((r) => setSavedCities(r.data)).catch(() => {});
  }, []);

  const loadCity = useCallback(async (city) => {
    setLoading(true);
    setError(null);
    setAnalysis(null);
    try {
      const [currentRes, historyRes, alertsRes] = await Promise.all([
        weatherAPI.current(city),
        weatherAPI.history(city),
        weatherAPI.alerts(city),
      ]);
      setCurrentWeather(currentRes.data);
      setHistory(historyRes.data);
      setAlerts(alertsRes.data);
      setActiveCity(city);

      // Fetch forecast using coords
      const { coord } = currentRes.data;
      if (coord) {
        weatherAPI.forecast(coord.lat, coord.lon)
          .then((r) => setForecast(r.data))
          .catch(() => {});
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load weather data");
    } finally {
      setLoading(false);
    }
  }, []);

  const runAnalysis = useCallback(async (city) => {
    setAnalysing(true);
    try {
      const { data } = await weatherAPI.analyse(city || activeCity);
      setAnalysis(data.analysis);
      setCurrentWeather(data.current);
      // Refresh alerts after analysis
      const alertsRes = await weatherAPI.alerts(city || activeCity);
      setAlerts(alertsRes.data);
    } catch (err) {
      console.error("Analysis failed:", err);
    } finally {
      setAnalysing(false);
    }
  }, [activeCity]);

  const addCity = useCallback(async (payload) => {
    await weatherAPI.addCity(payload);
    const r = await weatherAPI.getCities();
    setSavedCities(r.data);
  }, []);

  const removeCity = useCallback(async (city) => {
    await weatherAPI.deleteCity(city);
    setSavedCities((prev) => prev.filter((c) => c.city !== city));
    if (activeCity === city) {
      setActiveCity(null);
      setCurrentWeather(null);
      setHistory([]);
      setAnalysis(null);
      setAlerts([]);
    }
  }, [activeCity]);

  const acknowledgeAlert = useCallback(async (id) => {
    await weatherAPI.acknowledgeAlert(id);
    setAlerts((prev) =>
      prev.map((a) => (a._id === id ? { ...a, acknowledged: true } : a))
    );
  }, []);

  // Called by socket hook to push live updates
  const pushLiveUpdate = useCallback((data) => {
    setCurrentWeather(data);
    setHistory((prev) => {
      const next = [...prev, { ...data, fetched_at: new Date().toISOString() }];
      return next.slice(-48);
    });
  }, []);

  const pushLiveAnalysis = useCallback((analysisData) => {
    setAnalysis(analysisData);
  }, []);

  return (
    <WeatherContext.Provider
      value={{
        savedCities,
        activeCity,
        currentWeather,
        history,
        analysis,
        alerts,
        forecast,
        loading,
        analysing,
        error,
        loadCity,
        runAnalysis,
        addCity,
        removeCity,
        acknowledgeAlert,
        pushLiveUpdate,
        pushLiveAnalysis,
        setCurrentWeather,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
}

export function useWeather() {
  const ctx = useContext(WeatherContext);
  if (!ctx) throw new Error("useWeather must be inside WeatherProvider");
  return ctx;
}
