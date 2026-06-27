import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : "/api",
  timeout: 20000,
});

export const weatherAPI = {
  search:           (q)                                    => api.get(`/weather/search?q=${encodeURIComponent(q)}`),
  current:          (city)                                 => api.get(`/weather/current/${encodeURIComponent(city)}`),
  forecast:         (lat, lon)                             => api.get(`/weather/forecast?lat=${lat}&lon=${lon}`),
  history:          (city)                                 => api.get(`/weather/history/${encodeURIComponent(city)}`),
  analyse:          (city)                                 => api.post("/weather/analyse", { city }),
  chat:             (city, question, currentWeather, forecast) =>
                                                              api.post("/weather/chat", { city, question, currentWeather, forecast }),
  alerts:           (city)                                 => api.get(`/weather/alerts/${encodeURIComponent(city)}`),
  acknowledgeAlert: (id)                                   => api.patch(`/weather/alerts/${id}/acknowledge`),
  getCities:        ()                                     => api.get("/weather/cities"),
  addCity:          (payload)                              => api.post("/weather/cities", payload),
  deleteCity:       (city)                                 => api.delete(`/weather/cities/${encodeURIComponent(city)}`),
};

export default api;
