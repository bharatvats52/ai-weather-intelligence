import FormattedText from "./components/FormattedText";
import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Wind,
  Droplets,
  Sun,
  Sunrise,
  Sunset,
  AlertTriangle,
  Sparkles,
  Loader2,
  MapPin,
  CloudRain,
  Thermometer,
  LayoutDashboard,
  LineChart,
  Bot,
  Map,
  Settings,
  CloudSun,
} from "lucide-react";
import AiChat from "./components/AiChat";
import DetailedForecast from "./components/DetailedForecast";
import WeatherMap from "./components/WeatherMap";
import SettingsView from "./components/SettingsView";

const API_BASE =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000"
    : "";

const DEFAULT_SETTINGS = {
  unit: "C",
  windUnit: "kmh",
  defaultCity: "Delhi",
  favorites: ["Delhi", "Mumbai", "Bengaluru", "London", "Tokyo"],
  rainThreshold: 50,
  aqiThreshold: 150,
  uvThreshold: 7,
};

const NAV_TABS = [
  { id: "dashboard", label: "Home Dashboard", icon: LayoutDashboard },
  { id: "forecast", label: "Detailed Forecast", icon: LineChart },
  { id: "chat", label: "AI Chat", icon: Bot },
  { id: "map", label: "Weather Map", icon: Map },
  { id: "settings", label: "Settings", icon: Settings },
];

function toTemp(c, unit) {
  return unit === "F" ? Math.round((c * 9) / 5 + 32) : Math.round(c);
}

function formatWind(kmh, windUnit) {
  return windUnit === "mph"
    ? `${Math.round(kmh * 0.621371)} mph`
    : `${Math.round(kmh)} km/h`;
}

function formatHour(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric" });
}

function formatTime(iso) {
  if (!iso) return "--";
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getAqiBadgeColor(aqi) {
  if (aqi == null) return "bg-slate-700 text-slate-300";
  if (aqi <= 50) return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
  if (aqi <= 100) return "bg-amber-500/20 text-amber-300 border-amber-500/40";
  if (aqi <= 150) return "bg-orange-500/20 text-orange-300 border-orange-500/40";
  return "bg-rose-500/20 text-rose-300 border-rose-500/40";
}

export default function App() {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("weather_ai_settings");
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [activeTab, setActiveTab] = useState("dashboard");
  const [query, setQuery] = useState(settings.defaultCity);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [plannerText, setPlannerText] = useState("");
  const [plannerLoading, setPlannerLoading] = useState(false);

  useEffect(() => {
    document.title = "AI Weather Intelligence";
  }, []);

  function updateSettings(next) {
    setSettings(next);
    localStorage.setItem("weather_ai_settings", JSON.stringify(next));
  }

  async function loadWeather(cityName) {
    setLoading(true);
    setError("");
    setPlannerText("");
    try {
      const res = await fetch(
        `${API_BASE}/api/weather?city=${encodeURIComponent(cityName)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load weather");
      setWeather(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGeneratePlanner() {
    if (!weather || plannerLoading) return;
    setPlannerLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/brief`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weather }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Planner generation failed");
      setPlannerText(data.brief);
    } catch (err) {
      setPlannerText(`Could not generate daily plan: ${err.message}`);
    } finally {
      setPlannerLoading(false);
    }
  }

  useEffect(() => {
    loadWeather(settings.defaultCity || "Delhi");
  }, []);

  // Smart Weather Intelligence: custom thresholds + anomaly detection
  const smartAlerts = useMemo(() => {
    if (!weather) return [];
    const list = [];
    const maxRain = Math.max(...weather.hourly.map((h) => h.rainProb), 0);
    if (maxRain >= settings.rainThreshold) {
      list.push(
        `Rain Alert: Up to ${maxRain}% chance of rain in the next 12 hours — carry an umbrella and adjust outdoor plans.`
      );
    }
    if (
      weather.airQuality.usAqi != null &&
      weather.airQuality.usAqi >= settings.aqiThreshold
    ) {
      list.push(
        `Air Quality Warning: US AQI is ${weather.airQuality.usAqi} (${weather.airQuality.category}) — wear a mask or limit outdoor exertion.`
      );
    }
    if ((weather.daily[0]?.uvMax ?? 0) >= settings.uvThreshold) {
      list.push(
        `UV Warning: Peak UV index hits ${weather.daily[0].uvMax} today — use SPF protection between 11 AM and 3 PM.`
      );
    }
    const daySwing = weather.daily[0].tempMax - weather.daily[0].tempMin;
    if (daySwing >= 12) {
      list.push(
        `Weather Anomaly Detected: Large ${Math.round(daySwing)}°C temperature swing today — dress in removable layers.`
      );
    }
    if (weather.daily.length > 1) {
      const tomorrowDelta = weather.daily[1].tempMax - weather.daily[0].tempMax;
      if (Math.abs(tomorrowDelta) >= 5) {
        list.push(
          `Sudden Change Alert: Tomorrow's high shifts by ${
            tomorrowDelta > 0 ? "+" : ""
          }${Math.round(tomorrowDelta)}°C compared to today.`
        );
      }
    }
    return list;
  }, [weather, settings]);

  function handleSearch(e) {
    e.preventDefault();
    if (query.trim()) loadWeather(query.trim());
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="lg:w-64 lg:min-h-screen bg-slate-900/70 border-b lg:border-b-0 lg:border-r border-slate-800 p-4 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
              <CloudSun className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-white">
                AI Weather Intelligence
              </h1>
              <p className="text-[11px] text-slate-400">Smart Forecast & Planner</p>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {NAV_TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  activeTab === id
                    ? "bg-sky-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block text-[11px] text-slate-500 px-2 pt-6 border-t border-slate-800">
          Weather & AQI by Open-Meteo.com (CC BY 4.0)
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Search & Favorite Cities Bar */}
        <header className="px-4 sm:px-6 py-4 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur sticky top-0 z-10 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">
                {NAV_TABS.find((t) => t.id === activeTab)?.label}
              </h2>
              {weather && (
                <p className="text-xs text-slate-400">
                  Showing live intelligence for {weather.location.name}, {weather.location.country}
                </p>
              )}
            </div>

            <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-80">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search city..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-sm font-medium text-white transition cursor-pointer"
              >
                Search
              </button>
            </form>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {settings.favorites.map((city) => (
              <button
                key={city}
                onClick={() => {
                  setQuery(city);
                  loadWeather(city);
                }}
                className={`text-xs px-3 py-1 rounded-full border transition cursor-pointer ${
                  weather?.location.name.toLowerCase() === city.toLowerCase()
                    ? "bg-sky-500/20 border-sky-500/60 text-sky-300"
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </header>

        {/* Screen Content */}
        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto flex-1 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm">
              {error}
            </div>
          )}

          {loading && !weather ? (
            <div className="flex items-center justify-center py-24 text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
              Loading live weather intelligence...
            </div>
          ) : (
            weather && (
              <>
                {/* SCREEN 1: HOME WEATHER DASHBOARD */}
                {activeTab === "dashboard" && (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-8 space-y-6">
                      {/* Smart Weather Intelligence */}
                      {smartAlerts.length > 0 && (
                        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
                          <div className="flex items-center gap-2 text-amber-300 font-medium text-sm">
                            <AlertTriangle className="w-4 h-4" />
                            Smart Weather Intelligence
                          </div>
                          <ul className="text-sm text-amber-100/90 space-y-1 list-disc list-inside">
                            {smartAlerts.map((alert, i) => (
                              <li key={i}>{alert}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Hero Current Weather + AQI */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2 p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/50 border border-slate-800">
                          <div className="flex items-center gap-1.5 text-slate-300 text-sm">
                            <MapPin className="w-4 h-4 text-sky-400" />
                            <span>
                              {weather.location.name}
                              {weather.location.region ? `, ${weather.location.region}` : ""},{" "}
                              {weather.location.country}
                            </span>
                          </div>

                          <div className="mt-4 flex items-end justify-between">
                            <div>
                              <div className="text-6xl font-bold text-white">
                                {toTemp(weather.current.temp, settings.unit)}°{settings.unit}
                              </div>
                              <p className="text-sky-300 font-medium mt-1">
                                {weather.current.condition}
                              </p>
                            </div>
                            <div className="text-right text-sm text-slate-400 space-y-1">
                              <div className="flex items-center justify-end gap-1">
                                <Thermometer className="w-4 h-4" />
                                Feels like {toTemp(weather.current.feelsLike, settings.unit)}°
                              </div>
                              <div>
                                H: {toTemp(weather.daily[0].tempMax, settings.unit)}° • L:{" "}
                                {toTemp(weather.daily[0].tempMin, settings.unit)}°
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-4 border-t border-slate-800 text-sm">
                            <div className="flex items-center gap-2">
                              <Droplets className="w-4 h-4 text-sky-400" />
                              <div>
                                <div className="text-xs text-slate-400">Humidity</div>
                                <div className="font-medium">{weather.current.humidity}%</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Wind className="w-4 h-4 text-sky-400" />
                              <div>
                                <div className="text-xs text-slate-400">Wind</div>
                                <div className="font-medium">
                                  {formatWind(weather.current.windSpeed, settings.windUnit)}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Sunrise className="w-4 h-4 text-amber-400" />
                              <div>
                                <div className="text-xs text-slate-400">Sunrise</div>
                                <div className="font-medium">
                                  {formatTime(weather.daily[0].sunrise)}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Sunset className="w-4 h-4 text-orange-400" />
                              <div>
                                <div className="text-xs text-slate-400">Sunset</div>
                                <div className="font-medium">
                                  {formatTime(weather.daily[0].sunset)}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
                          <div>
                            <div className="text-xs uppercase tracking-wider text-slate-400">
                              Air Quality & UV
                            </div>
                            <div className="mt-3 flex items-baseline gap-2">
                              <span className="text-4xl font-bold text-white">
                                {weather.airQuality.usAqi ?? "N/A"}
                              </span>
                              <span className="text-xs text-slate-400">US AQI</span>
                            </div>
                            <span
                              className={`inline-block mt-2 text-xs px-2.5 py-1 rounded-full border ${getAqiBadgeColor(
                                weather.airQuality.usAqi
                              )}`}
                            >
                              {weather.airQuality.category}
                            </span>
                          </div>

                          <div className="mt-6 space-y-2 text-sm border-t border-slate-800 pt-3">
                            <div className="flex justify-between text-slate-300">
                              <span className="text-slate-400">PM2.5</span>
                              <span>{weather.airQuality.pm25 ?? "N/A"} µg/m³</span>
                            </div>
                            <div className="flex justify-between text-slate-300">
                              <span className="text-slate-400">PM10</span>
                              <span>{weather.airQuality.pm10 ?? "N/A"} µg/m³</span>
                            </div>
                            <div className="flex justify-between text-slate-300">
                              <span className="text-slate-400 flex items-center gap-1">
                                <Sun className="w-3.5 h-3.5 text-amber-400" /> UV Index
                              </span>
                              <span>{weather.airQuality.uvIndex ?? "N/A"}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* AI Daily Planner & Clothing Assistant */}
                      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 font-semibold text-white">
                            <Sparkles className="w-4 h-4 text-sky-400" />
                            AI Daily Planner & Clothing Assistant
                          </div>
                          <button
                            onClick={handleGeneratePlanner}
                            disabled={plannerLoading}
                            className="text-xs px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-medium flex items-center gap-1.5 transition cursor-pointer"
                          >
                            {plannerLoading ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Planning...
                              </>
                            ) : (
                              "Plan My Day"
                            )}
                          </button>
                        </div>

                        {plannerText ? (
                          <div className="text-sm text-slate-200 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                            <FormattedText text={plannerText} />
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400">
                            Click <strong className="text-slate-200">Plan My Day</strong> for AI
                            clothing recommendations, the best outdoor activity window, and trip
                            advice for {weather.location.name}.
                          </p>
                        )}
                      </div>

                      {/* Next 12 Hours Snapshot */}
                      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-sm font-semibold text-white">Next 12 Hours</h3>
                          <button
                            onClick={() => setActiveTab("forecast")}
                            className="text-xs text-sky-400 hover:underline cursor-pointer"
                          >
                            Open graphs & 7-day analytics →
                          </button>
                        </div>
                        <div className="flex gap-3 overflow-x-auto pb-2">
                          {weather.hourly.map((h) => (
                            <div
                              key={h.time}
                              className="min-w-[84px] p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-center space-y-1.5"
                            >
                              <div className="text-xs text-slate-400">{formatHour(h.time)}</div>
                              <div className="text-lg font-semibold text-white">
                                {toTemp(h.temp, settings.unit)}°
                              </div>
                              <div className="text-[11px] text-sky-300 flex items-center justify-center gap-1">
                                <CloudRain className="w-3 h-3" />
                                {h.rainProb}%
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Quick AI Agent Sidebar on Dashboard */}
                    <div className="xl:col-span-4 xl:sticky xl:top-28">
                      <AiChat activeCity={weather.location.name} />
                    </div>
                  </div>
                )}

                {/* SCREEN 2: DETAILED FORECAST & ANALYTICS */}
                {activeTab === "forecast" && (
                  <DetailedForecast weather={weather} unit={settings.unit} />
                )}

                {/* SCREEN 3: FULL AI CHAT SCREEN */}
                {activeTab === "chat" && (
                  <AiChat activeCity={weather.location.name} fullScreen />
                )}

                {/* SCREEN 4: INTERACTIVE WEATHER MAP */}
                {activeTab === "map" && <WeatherMap location={weather.location} />}

                {/* SCREEN 5: SETTINGS */}
                {activeTab === "settings" && (
                  <SettingsView settings={settings} onUpdateSettings={updateSettings} />
                )}
              </>
            )
          )}
        </main>
      </div>
    </div>
  );
}