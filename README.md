# AI Weather Intelligence

An AI-powered weather forecasting, air quality, and daily planning platform that explains what the weather **means** and what you **should do**—backed by live Open-Meteo data and a tool-calling Gemini AI agent.

**Live Demo:** [ai-weather-intelligence-orcin.vercel.app](https://ai-weather-intelligence-orcin.vercel.app)

---

## Key Features

### 1. Home Weather Dashboard
- **Live Conditions:** Current temperature, feels-like temperature, humidity, wind speed, sunrise/sunset, and daily high/low ranges.
- **Air Quality & UV Panel:** Real-time US AQI score with color-coded health category, PM2.5, PM10, and UV index.
- **Smart Weather Intelligence:** Automatic rain alerts, AQI/UV warnings, large day/night temperature swing anomaly detection, and sudden day-to-day temperature shift alerts.
- **AI Daily Planner & Clothing Assistant:** One-click daily brief recommending outfits, accessories, optimal outdoor activity windows, and key precautions.

### 2. Detailed Forecast & Analytics
- **Weather Pattern Summary:** 7-day average high, warmest day, peak rain risk, and largest day/night temperature gap.
- **Visual Charts:** 12-hour SVG temperature curve and 12-hour rainfall probability bar chart.
- **Multi-City Intelligence:** Side-by-side live weather, rain probability, and AQI comparison between any two cities.
- **7-Day Forecast Breakdown:** Daily conditions, rain probability, max UV, and min/max temperatures.

### 3. AI Weather Agent & Voice Assistant
- **Grounded Tool Calling:** The agent never fabricates weather metrics—it calls server-side tools (`get_weather_report`, `compare_cities`) to fetch real data before responding.
- **Voice Weather Assistant:** Built-in browser Speech Recognition microphone support for hands-free queries.
- **Structured Responses:** Renders Markdown headings, bullet lists, and formatted comparison tables alongside live badges showing which tools the agent executed.

### 4. Interactive Weather Map
- Embedded Windy radar map automatically centered on the active city's coordinates with switchable layers for **Rain & Radar**, **Wind**, **Temperature**, **Clouds**, and **Pressure**.

### 5. Customizable Settings
- Switch between **°C / °F** and **km/h / mph**, manage saved favorite cities and default startup city, and tune custom rain, AQI, and UV alert thresholds (persisted in `localStorage`).

---

## How the AI Agent Works

```text
User Question ("Compare weather in Delhi and Bengaluru")
        │
        ▼
Express Backend (/api/agent/chat)
        │
        ▼
Gemini API (Tool Selection: get_weather_report / compare_cities)
        │
        ▼
Open-Meteo APIs (Geocoding + Forecast + Air Quality, with 5-min cache)
        │
        ▼
Gemini API synthesizes live data into actionable advice & tables
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React, Vite, Tailwind CSS v4, Lucide React |
| **Backend** | Node.js, Express (ES Modules) |
| **AI Agent** | Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`) |
| **Weather & AQI Data** | Open-Meteo Forecast, Geocoding & Air Quality APIs |
| **Radar Map** | Windy Embed API |
| **Deployment** | Vercel (Multi-Service Deployment) |

---

## Project Structure

```text
ai-weather-intelligence/
├── vercel.json
├── client/
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       └── components/
│           ├── AiChat.jsx
│           ├── DetailedForecast.jsx
│           ├── FormattedText.jsx
│           ├── SettingsView.jsx
│           └── WeatherMap.jsx
└── server/
    ├── package.json
    └── src/
        ├── index.js
        ├── weatherService.js
        └── agentService.js
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend health check |
| `GET` | `/api/weather?city=Delhi` | Live current weather, AQI, 12-hour & 7-day forecast, and alerts |
| `GET` | `/api/compare?cityA=Delhi&cityB=Mumbai` | Side-by-side live comparison of two cities |
| `POST` | `/api/brief` | Generates the AI Daily Planner & Clothing Assistant brief |
| `POST` | `/api/agent/chat` | Conversational tool-calling AI Weather Agent |

---

## Local Development

### Prerequisites
- Node.js v18+
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the repository
```bash
git clone [https://github.com/bharatvats52/ai-weather-intelligence.git](https://github.com/bharatvats52/ai-weather-intelligence.git)
cd ai-weather-intelligence
```

### 2. Start the backend server
```bash
cd server
npm install
```

Create a `server/.env` file:
```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
CLIENT_ORIGIN=http://localhost:5173
```

Run the backend:
```bash
npm run dev
```

### 3. Start the frontend client
Open a second terminal from the project root:
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Deployment (Vercel)

This project uses `vercel.json` with Vercel Services to serve both the Vite frontend (`client/`) and Express backend (`server/`) under a single domain.

Add the following environment variables in **Vercel → Project Settings → Environment Variables**:
- `GEMINI_API_KEY` — Your Google AI Studio API key
- `GEMINI_MODEL` — `gemini-3.5-flash-lite`

---

## Data Attribution

Weather forecast, geocoding, and air quality data provided by [Open-Meteo.com](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
