# SkyWatcher

I built SkyWatcher as a personal project to learn full-stack development with the MERN stack. What started as a simple weather app turned into a real-time monitoring dashboard after I got interested in WebSockets and wanted to avoid the usual "click to refresh" pattern most weather apps use.

---

## Why I built this

I wanted to go beyond a basic CRUD app while learning full-stack development. So I added WebSocket-based live updates, a background cron job that auto-polls weather every 5 minutes, and integrated Gemini AI for weather analysis and a chat assistant.

The trickiest part was handling Gemini's rate limits — I ended up building a 3-layer fallback system so the chat always works even when the API quota runs out.

---

## What it does

The feature I'm most proud of is the AI fallback system. When Gemini reaches its rate limits, the application doesn't fail. Instead, it automatically falls back to a rule-based engine that continues providing useful responses using live weather data.

- Tracks multiple cities simultaneously — server polls weather every 5 minutes via a background cron job
- Pushes updates to the browser via WebSocket (Socket.IO) — no page refresh, no manual fetch
- Gemini AI analyzes conditions and gives a comfort score, trip rating, anomaly alerts, and a short-term prediction
- AI chat assistant answers natural language questions — "What should I wear?", "What's tomorrow like?"
- Stores weather snapshots in MongoDB with a 7-day auto-expiry, shown as a temperature history chart
- Smart fallback — chat still works even when Gemini hits its daily limit

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| State management | React Context API |
| Charts | Recharts |
| Real-time (client) | Socket.IO client |
| HTTP client | Axios |
| Backend | Node.js + Express |
| Real-time (server) | Socket.IO server |
| Scheduler | node-cron |
| Database | MongoDB Atlas + Mongoose |
| AI | Google Gemini 2.0 Flash |
| Weather data | WeatherAPI.com |
| Rate limiting | express-rate-limit |
| Deployment | Vercel + Render |

---

# Screenshots

## Home Page

![Home Page](Screenshots/%20Home.png)

## Weather Search

![Weather Search](Screenshots/%20Search.png)

## Project Structure

```
skywatcher/
│
├── client/    # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── AIInsights.jsx      # AI panel, comfort score, trip rating, chat
│   │   │   ├── AlertsPanel.jsx     # Dismissible AI-generated alerts
│   │   │   ├── CitySearch.jsx      # Debounced city autocomplete search
│   │   │   ├── CitySidebar.jsx     # Saved cities sidebar
│   │   │   ├── ForecastStrip.jsx   # 3-day forecast cards
│   │   │   ├── HistoryChart.jsx    # Recharts temperature history
│   │   │   └── WeatherCard.jsx     # Main current weather display
│   │   ├── context/
│   │   │   └── WeatherContext.jsx  # Global state + socket update handlers
│   │   ├── hooks/
│   │   │   └── useWeatherSocket.js # Socket.IO subscription hook
│   │   ├── utils/
│   │   │   └── api.js              # Axios client + all API methods
│   │   ├── App.jsx                 # Root layout + ErrorBoundary
│   │   └── index.css               # CSS variables and design system
│   ├── index.html
│   ├── .env.example
│   └── vite.config.js
├── Screenshots/
│   ├── Home.png
│   └── Search.png
├── server/                 # Node.js + Express backend
│   ├── models/
│   │   └── Weather.js          # WeatherSnapshot, Alert, SavedCity schemas
│   ├── routes/
│   │   └── weather.js          # All REST API endpoints
│   ├── utils/
│   │   ├── aiService.js        # Gemini AI analysis + chat + fallback logic
│   │   └── weatherService.js   # WeatherAPI wrapper + response normalizer
│   ├── index.js                # Express + Socket.IO + cron scheduler
│   └── .env.example
│
└── package.json  # Root scripts
```

---

## How the real-time pipeline works

```
node-cron (every 5 min)
    │
    ├── calls WeatherAPI for each saved city
    ├── saves snapshot to MongoDB
    └── emits "weather:update" via Socket.IO
              │
              └── browser receives event → WeatherContext updates → UI re-renders
```

The browser never polls for updates. Instead, the server pushes live weather updates through Socket.IO, reducing unnecessary API requests.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/weather/search?q=London` | City autocomplete |
| GET | `/api/weather/current/:city` | Live weather + save snapshot |
| GET | `/api/weather/forecast?lat=&lon=` | 3-day forecast |
| GET | `/api/weather/history/:city` | Last 48 snapshots from DB |
| POST | `/api/weather/analyse` | Run Gemini AI analysis |
| POST | `/api/weather/chat` | AI chat assistant |
| GET | `/api/weather/alerts/:city` | Get alerts |
| PATCH | `/api/weather/alerts/:id/acknowledge` | Dismiss alert |
| GET | `/api/weather/cities` | Get saved cities |
| POST | `/api/weather/cities` | Save a city |
| DELETE | `/api/weather/cities/:city` | Remove city |
| GET | `/api/health` | Server uptime check |

### WebSocket events

| Event | Direction | Description |
|-------|-----------|-------------|
| `subscribe` | Client → Server | Join a city's update room |
| `unsubscribe` | Client → Server | Leave a city's room |
| `weather:update` | Server → Client | Live weather data push |
| `weather:analysis` | Server → Client | AI analysis push |

---

## Getting Started

### Prerequisites

- Node.js 18+
- [WeatherAPI.com](https://weatherapi.com) key — free, 1 million calls/month
- [Google Gemini](https://aistudio.google.com) API key — free tier available
- [MongoDB Atlas](https://cloud.mongodb.com) account — free M0 cluster (512MB)

### 1. Clone the repo

```bash
git clone https://github.com/sahilposwal35-wq/skywatcher.git
cd skywatcher
```

### 2. Install dependencies

```bash
npm run install:all
```

Or manually:

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Set up environment variables

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/skywatcher?retryWrites=true&w=majority
WEATHER_API_KEY=your_key_here
GEMINI_API_KEY=your_key_here
WEATHER_POLL_INTERVAL=300000
```

```bash
cd ../client
cp .env.example .env
```

### 4. Run

```bash
npm run dev
```

Or in two separate terminals:

```bash
# Terminal 1 — backend (port 5000)
cd server && npm run dev

# Terminal 2 — frontend (port 5173)
cd client && npm run dev
```

---

## Troubleshooting

**Weather fetch failed**
Check `WEATHER_API_KEY` in `.env`. Make sure it's active on the WeatherAPI dashboard.

**DB connection failed (querySrv ECONNREFUSED)**
Check your `MONGODB_URI` — make sure `<password>` is replaced. Also check that Atlas Network Access allows `0.0.0.0/0`. Some networks block port 27017 — try a mobile hotspot.

**AI returns 429 Too Many Requests**
Gemini free tier daily limit is hit. Wait until midnight Pacific time or create a new key at aistudio.google.com. The fallback engine still answers questions automatically.

**Black screen in browser**
Press F12 → Console and check for red errors. Usually a missing `.env` file or `node_modules` not installed in `client/`.

---

## Planned features

- [ ] JWT authentication — personal city lists per account
- [ ] Redis caching — cut WeatherAPI calls for popular cities
- [ ] Email/SMS alerts via Nodemailer or Twilio

---

## License

MIT — free to use, modify, and distribute.