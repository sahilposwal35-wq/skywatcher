const axios = require("axios");
const BASE = "https://api.weatherapi.com/v1";
const KEY  = () => process.env.WEATHER_API_KEY;
/**
 * Fetch current weather for a city name
 * WeatherAPI docs
 */
async function fetchCurrentWeather(city) {
  const { data } = await axios.get(`${BASE}/current.json`, {
    params: { key: KEY(), q: city, aqi: "no" },
  });
  return normalizeCurrentWeather(data);
}
/*
 * Fetch current weather by coordinates
 */
async function fetchWeatherByCoords(lat, lon) {
  const { data } = await axios.get(`${BASE}/current.json`, {
    params: { key: KEY(), q: `${lat},${lon}`, aqi: "no" },
  });
  return normalizeCurrentWeather(data);
}
/**
 * Fetch 5-day forecast
 * WeatherAPI free plan gives 3 days, paid gives 14
 */
async function fetchForecast(lat, lon) {
  const { data } = await axios.get(`${BASE}/forecast.json`, {
 params: { key: KEY(), q: `${lat},${lon}`, days: 3, aqi: "no", alerts: "no" },
  });
  return normalizeForecast(data);
}

/**
 * Search city suggestions (autocomplete)
 */
async function geocodeCity(query) {
  const { data } = await axios.get(`${BASE}/search.json`, {
    params: { key: KEY(), q: query },
  });
  return data.map((r) => ({
    name:    r.name,
    country: r.country,
    state:   r.region || null,
    lat:     r.lat,
    lon:     r.lon,
    display: r.region
      ? `${r.name}, ${r.region}, ${r.country}`
      : `${r.name}, ${r.country}`,
  }));
}

//Normalizers 
// These convert WeatherAPI's shape into the same shape
function normalizeCurrentWeather(d) {
  const loc = d.location;
  const cur = d.current;

  // WeatherAPI gives local time as string 
  const localEpoch = loc.localtime_epoch
    ? new Date(loc.localtime_epoch * 1000)
    : new Date();

  // Sunrise/sunset come from the forecast endpoint, not current.
  // WeatherAPI current doesn't include them, so we use a rough estimate.
  // If you call fetchForecast too, you can get exact times.
  const sunriseEpoch = loc.localtime_epoch
    ? new Date((loc.localtime_epoch - 3 * 3600) * 1000)  // ~3hrs before local time
    : new Date();
  const sunsetEpoch = new Date(sunriseEpoch.getTime() + 13 * 3600 * 1000); // ~13hrs after

  return {
    city:                loc.name,
    country:             loc.country,
    coord:               { lat: loc.lat, lon: loc.lon },

    temp:                cur.temp_c         ?? 0,
    feels_like:          cur.feelslike_c    ?? 0,
    temp_min:            cur.temp_c         ?? 0,   // WeatherAPI current has no min/max
    temp_max:            cur.temp_c         ?? 0,   // those come from forecast
    humidity:            cur.humidity       ?? 0,
    pressure:            cur.pressure_mb    ?? 0,
    wind_speed:          msFromKph(cur.wind_kph),   // convert kph → m/s
    wind_deg:            cur.wind_degree    ?? 0,
    visibility:          kmToMetres(cur.vis_km),    // convert km → metres
    clouds:              cur.cloud          ?? 0,

    weather_main:        cur.condition.text,
    weather_description: cur.condition.text.toLowerCase(),
    // WeatherAPI icons 
    weather_icon:        cur.condition.icon
      ? cur.condition.icon.replace("//", "https://")
      : null,

    uv_index:   cur.uv       ?? null,
    sunrise:    sunriseEpoch,
    sunset:     sunsetEpoch,
    fetched_at: localEpoch,
  };
}

function normalizeForecast(d) {
  // Shape the forecast into the same structure ForecastStrip.jsx expects
  const daily = d.forecast.forecastday.map((day) => {
    const astro = day.astro;
    return {
      dt:   new Date(day.date).getTime() / 1000,
      temp: {
        min: day.day.mintemp_c,
        max: day.day.maxtemp_c,
      },
      weather: [{
        description: day.day.condition.text,
        icon:        day.day.condition.icon
          ? day.day.condition.icon.replace("//", "https://")
          : null,
      }],
      humidity: day.day.avghumidity,
      pop:      day.day.daily_chance_of_rain / 100,  // 0–1
      sunrise:  astro?.sunrise,
      sunset:   astro?.sunset,
    };
  });

  return { daily };
}

//Helpers
function msFromKph(kph) {
  if (!kph) return 0;
  return Math.round((kph / 3.6) * 10) / 10;   // kph ÷ 3.6 = m/s
}

function kmToMetres(km) {
  if (!km) return 0;
  return km * 1000;
}
module.exports = { fetchCurrentWeather, fetchWeatherByCoords, fetchForecast, geocodeCity };
