import { useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

let socketInstance = null;

function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ["websocket"],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
  }
  return socketInstance;
}
/**
 * useWeatherSocket(city, { onUpdate, onAnalysis })   * Subscribes to real-time weather updates for a city.  */
export function useWeatherSocket(city, { onUpdate, onAnalysis } = {}) {
  const socket = useRef(getSocket());

  const subscribe = useCallback((c) => {
    socket.current.emit("subscribe", c);
  }, []);

  const unsubscribe = useCallback((c) => {
    socket.current.emit("unsubscribe", c);
  }, []);

  useEffect(() => {
    if (!city) return;
    const s = socket.current;

    subscribe(city);

    const handleUpdate = (payload) => {
      if (payload.city === city && onUpdate) onUpdate(payload);
    };
    const handleAnalysis = (payload) => {
      if (payload.city === city && onAnalysis) onAnalysis(payload);
    };

    s.on("weather:update", handleUpdate);
    s.on("weather:analysis", handleAnalysis);

    return () => {
      unsubscribe(city);
      s.off("weather:update", handleUpdate);
      s.off("weather:analysis", handleAnalysis);
    };
  }, [city, onUpdate, onAnalysis, subscribe, unsubscribe]);

  return { socket: socket.current };
}
