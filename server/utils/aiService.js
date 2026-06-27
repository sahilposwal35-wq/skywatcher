const { GoogleGenerativeAI } = require("@google/generative-ai");
let client;
function getClient() {
  if (!client) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error("GEMINI_API_KEY is missing from .env");
    client = new GoogleGenerativeAI(key);
  }
  return client;
}

const MODEL          = "gemini-2.0-flash";
const MODEL_FALLBACK = "gemini-1.5-flash";

//Weather analysis
async function analyseWeather(current, history = []) {
  const recentTemps = history.slice(-12).map((h) => h.temp);
  const avgTemp = recentTemps.length > 0
    ? (recentTemps.reduce((a, b) => a + b, 0) / recentTemps.length).toFixed(1)
    : null;

  const prompt = `You are SkyWatcher AI — a meteorological analyst.

Current conditions for ${current.city}, ${current.country}:
- Temperature: ${current.temp}°C (feels like ${current.feels_like}°C)
- Humidity: ${current.humidity}%
- Wind: ${current.wind_speed} m/s
- Condition: ${current.weather_description}
- Pressure: ${current.pressure} hPa
- Clouds: ${current.clouds}%
- Visibility: ${(current.visibility / 1000).toFixed(1)}km
${avgTemp ? `- 1-hour rolling avg: ${avgTemp}°C` : ""}

Comfort score rules — follow STRICTLY:
- 0-15   → Life-threatening (below -10°C or above 48°C)
- 16-30  → Very uncomfortable (below 0°C or above 42°C)
- 31-45  → Uncomfortable (0-10°C or 38-42°C, humidity >85%)
- 46-60  → Below average (10-15°C or 35-38°C)
- 61-70  → Acceptable (15-18°C or 30-35°C)
- 71-82  → Comfortable (18-26°C, humidity 40-65%)
- 83-92  → Very comfortable (20-24°C, humidity 45-60%)
- 93-100 → Perfect (22°C, 50% humidity, sunny)

Trip rating: excellent(83+) good(71-82) moderate(61-70) poor(46-60) avoid(<46)

Respond ONLY with raw JSON, no code fences:
{"summary":"<2 sentences>","anomalies":[],"alerts":[],"tip":"<outdoor advice>","comfort_score":<0-100>,"possibility":"<next few hours prediction>","trip_rating":"<excellent|good|moderate|poor|avoid>","trip_reason":"<1 sentence>"}`.trim();

  try {
    const model  = getClient().getGenerativeModel({ model: MODEL });
    const result = await model.generateContent(prompt);
    const raw    = result.response.text().trim()
      .replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim();
    return JSON.parse(raw);
  } catch (err) {
    console.error("[AI] analyseWeather failed:", err.message);
    const t     = current.temp;
    const score = t < 0 ? 20 : t < 10 ? 38 : t < 18 ? 58 : t < 26 ? 85 : t < 32 ? 68 : t < 38 ? 48 : t < 42 ? 30 : 15;
    return {
      summary:       `${current.city} is currently ${current.weather_description} at ${current.temp}°C.`,
      anomalies:     [],
      alerts:        [],
      tip:           "Check local conditions before heading out.",
      comfort_score: score,
      possibility:   "Conditions appear stable for the next few hours.",
      trip_rating:   score > 82 ? "excellent" : score > 70 ? "good" : score > 60 ? "moderate" : score > 45 ? "poor" : "avoid",
      trip_reason:   `Based on ${current.temp}°C and ${current.humidity}% humidity.`,
    };
  }
}

// Chat 
async function chatWithWeather(question, current, history = [], forecast = null) {
  if (!current || !current.city) throw new Error("No weather data available");

  const recentTemps = history.slice(-6).map(h => `${h.temp}°C`).join(", ");
  const vis = current.visibility ? `${(current.visibility / 1000).toFixed(1)}km` : "unknown";

  const forecastText = forecast?.daily?.length > 0
    ? "\nForecast:\n" + forecast.daily.slice(0, 3).map((d, i) => {
        const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : "Day after tomorrow";
        return `- ${label}: ${d.weather[0].description}, high ${Math.round(d.temp.max)}°C, low ${Math.round(d.temp.min)}°C, rain ${Math.round((d.pop || 0) * 100)}%`;
      }).join("\n")
    : "";

  const prompt = `You are SkyWatcher AI — a friendly, casual, helpful weather assistant for ${current.city}, ${current.country}.

Current weather: ${current.temp}°C (feels ${current.feels_like}°C), ${current.humidity}% humidity, ${current.wind_speed}m/s wind, ${current.weather_description}, visibility ${vis}, pressure ${current.pressure}hPa.
${recentTemps ? `Trend: ${recentTemps}` : ""}
${forecastText}

User says: "${question}"

Rules:
- Answer ANY question — weather, greetings, date advice, food, trip plans, casual chat, clothing, activities
- For weather questions: use the actual numbers above, be specific
- For casual questions (hi, thanks, should I go on a date, what to eat): be warm and fun, weave in weather naturally if relevant
- For forecast questions (tomorrow, next 2 days): use the forecast data above
- Keep answer to 2-3 sentences max
- Use emojis occasionally to feel friendly
- Never say you can't answer something unrelated — just be helpful and conversational`;

  const models = [MODEL, MODEL_FALLBACK];

  for (const modelName of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[Chat] ${modelName} attempt ${attempt} — "${question}"`);
        const apiCall = getClient().getGenerativeModel({ model: modelName }).generateContent(prompt);
        const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("timed out after 12s")), 12000));
        const result  = await Promise.race([apiCall, timeout]);
        const answer  = result.response.text().trim();
        console.log(`[Chat] ✓ Success (${modelName})`);
        return answer;
      } catch (err) {
        const isRate = err.message?.includes("429") || err.message?.includes("quota");
        console.log(`[Chat] ✗ ${modelName} attempt ${attempt}: ${err.message}`);
        if (isRate && attempt === 1) {
          console.log("[Chat] Rate limited — waiting 8s...");
          await new Promise(r => setTimeout(r, 8000));
          continue;
        }
        break;
      }
    }
  }

  console.log("[Chat] All AI attempts failed — using smart static fallback");
  return generateStaticAnswer(question, current, forecast);
}

//Smart static fallback 
function generateStaticAnswer(question, current, forecast = null) {
  const q       = question.toLowerCase().trim();
  const t       = current.temp;
  const rain    = current.weather_description?.toLowerCase().includes("rain");
  const windy   = current.wind_speed > 8;
  const hot     = t > 33;
  const cold    = t < 10;
  const perfect = t >= 20 && t <= 28 && !rain && current.humidity < 70;

  const tomorrow = forecast?.daily?.[1];
  const dayAfter = forecast?.daily?.[2];
  const descDay  = (d, label) => d
    ? `${label}: ${d.weather[0].description}, ${Math.round(d.temp.max)}°C high, ${Math.round((d.pop||0)*100)}% rain chance`
    : null;

  // Greetings
  if (q.match(/^(hi|hello|hey|hii|helo|sup|yo|howdy|namaste|hola|hai)[\s!?.]*$/)) {
    return `Hey! 👋 I'm SkyWatcher AI. It's ${current.weather_description} in ${current.city} at ${t}°C right now. Ask me anything!`;
  }

  // Bye
  if (q.match(/^(thanks|thank you|thx|ty|bye|goodbye|ok|okay|cool|great|nice|good|awesome|perfect|done)[\s!?.]*$/)) {
    return `Anytime! 🌤️ Stay weather-aware in ${current.city}. Come back anytime!`;
  }

  // Who/what are you
  if (q.includes("who are you") || q.includes("what are you") || q.includes("how are you")) {
    return `I'm SkyWatcher AI — your personal weather assistant! 🌦️ Currently tracking ${current.weather_description} at ${t}°C in ${current.city}. What can I help you with?`;
  }

  // Date/romantic
  if (q.includes("date") || q.includes("romantic") || q.includes("girlfriend") || q.includes("boyfriend") || q.includes("partner") || q.includes("proposal")) {
    if (perfect) return `Perfect weather for a date! 🌹 ${t}°C and ${current.weather_description} in ${current.city} — outdoor dinner or a sunset walk would be magical!`;
    if (rain)    return `It's rainy in ${current.city} — skip outdoors! A cosy café, movie night, or indoor dinner is actually more romantic ☕🎬`;
    if (hot)     return `It's hot at ${t}°C — plan an evening date after sunset in ${current.city} when it cools down. Rooftop dinner? 🌙`;
    if (cold)    return `Brr, ${t}°C in ${current.city}! A warm indoor date — restaurant, café, or museum — sounds cosy and perfect 🧣`;
    return `Weather is ${current.weather_description} at ${t}°C in ${current.city} — decent for a date, just dress for it!`;
  }

  // Tomorrow / forecast
  if (q.includes("tomorrow") || q.includes("next day") || q.includes("2 day") || q.includes("two day") || q.includes("forecast") || q.includes("predict") || q.includes("upcoming")) {
    const t1 = descDay(tomorrow, "Tomorrow");
    const t2 = descDay(dayAfter, "Day after");
    if (t1 || t2) return [t1, t2].filter(Boolean).join(". ") + ".";
    return `Forecast data isn't available, but right now it's ${current.weather_description} at ${t}°C in ${current.city}.`;
  }

  // Food / drinks
  if (q.includes("food") || q.includes("eat") || q.includes("drink") || q.includes("lunch") || q.includes("dinner") || q.includes("chai") || q.includes("coffee") || q.includes("tea") || q.includes("snack")) {
    if (rain || cold) return `Perfect weather for hot chai ☕ or a warm soup — it's ${current.weather_description} at ${t}°C in ${current.city}!`;
    if (hot)          return `Stay cool! Cold drinks, lassi, or ice cream are great at ${t}°C in ${current.city} 🍦`;
    return `Nice ${t}°C weather in ${current.city} — any food works! Maybe something light since it's ${current.weather_description}.`;
  }

  // Sleep / stay home
  if (q.includes("sleep") || q.includes("nap") || q.includes("stay home") || q.includes("indoors") || q.includes("inside") || q.includes("netflix") || q.includes("movie")) {
    if (rain) return `100% — ${current.weather_description} in ${current.city} at ${t}°C is literally perfect stay-home weather! 😴🎬`;
    return `It's ${current.weather_description} at ${t}°C in ${current.city} — you could go out, but cosy indoors is always valid!`;
  }

  // Umbrella / rain
  if (q.includes("umbrella") || q.includes("rain") || q.includes("wet") || q.includes("drizzle")) {
    return rain
      ? `Yes! Bring an umbrella ☂️ — it's ${current.weather_description} in ${current.city} right now.`
      : `No umbrella needed — ${current.weather_description} in ${current.city}, no rain right now.`;
  }

  // Clothing
  if (q.includes("wear") || q.includes("cloth") || q.includes("dress") || q.includes("outfit") || q.includes("jacket")) {
    return t < 10 ? `Heavy jacket and layers — it's cold at ${t}°C in ${current.city} 🧥`
         : t < 18 ? `Light jacket or sweater is perfect at ${t}°C in ${current.city}.`
         : t < 28 ? `Light clothing is ideal for ${t}°C in ${current.city} 👕`
         : `Light breathable clothes — it's hot at ${t}°C in ${current.city} ☀️`;
  }

  // Exercise
  if (q.includes("exercise") || q.includes("run") || q.includes("walk") || q.includes("jog") || q.includes("sport") || q.includes("gym") || q.includes("workout")) {
    return t > 38 || rain ? `Not ideal outside — ${current.weather_description} at ${t}°C in ${current.city}. Indoor workout today! 🏋️`
         : cold            ? `Cold at ${t}°C — warm up well before exercising outside in ${current.city}.`
         : `Good for outdoor activity — ${t}°C and ${current.weather_description} in ${current.city} 🏃`;
  }

  // Driving
  if (q.includes("driv") || q.includes("road") || q.includes("commute") || q.includes("safe") || q.includes("travel")) {
    return windy || rain
      ? `Be careful — ${current.weather_description} with ${current.wind_speed}m/s winds in ${current.city}. Drive slow 🚗`
      : `Roads look fine — ${current.weather_description} in ${current.city}, ${(current.visibility/1000).toFixed(1)}km visibility.`;
  }

  // Go out / weekend
  if (q.includes("go out") || q.includes("outing") || q.includes("picnic") || q.includes("park") || q.includes("weekend")) {
    if (perfect) return `Yes, great time to go out! 🌞 ${t}°C and ${current.weather_description} in ${current.city} — enjoy it!`;
    if (rain)    return `It's rainy in ${current.city} — maybe save the outing for later or go prepared.`;
    return `${t}°C and ${current.weather_description} in ${current.city} — decent for going out!`;
  }

  // Humidity
  if (q.includes("humid") || q.includes("muggy") || q.includes("sticky")) {
    return current.humidity > 80
      ? `Very humid at ${current.humidity}% in ${current.city} — it'll feel sticky outside 😓`
      : `Humidity is ${current.humidity}% in ${current.city} — fairly comfortable.`;
  }

  // Wind
  if (q.includes("wind") || q.includes("breeze") || q.includes("windy")) {
    return current.wind_speed > 10
      ? `Windy at ${current.wind_speed}m/s in ${current.city} — hold onto your hat! 🌬️`
      : `Light breeze at ${current.wind_speed}m/s in ${current.city} — pleasant.`;
  }

  // Default 
  return `In ${current.city} right now: ${current.weather_description}, ${t}°C, ${current.humidity}% humidity, ${current.wind_speed}m/s wind. 🌡️ What would you like to know?`;
}

async function detectAnomalies(current, history) {
  if (history.length < 3) return null;
  return await analyseWeather(current, history);
}

module.exports = { analyseWeather, detectAnomalies, chatWithWeather };
