import { useState, useEffect } from "react";
import { CloudRain, TrendingUp, ArrowLeftRight, Loader2 } from "lucide-react";

const API_BASE =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000"
    : "";

function toTemp(c, unit) {
  return unit === "F" ? Math.round((c * 9) / 5 + 32) : Math.round(c);
}

function formatHour(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric" });
}

function formatDay(dateStr, idx) {
  if (idx === 0) return "Today";
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function DetailedForecast({ weather, unit }) {
  const [cityA, setCityA] = useState(weather.location.name);
  const [cityB, setCityB] = useState(
    weather.location.name.toLowerCase() === "mumbai" ? "Bengaluru" : "Mumbai"
  );
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [compareErr, setCompareErr] = useState("");

  useEffect(() => {
    setCityA(weather.location.name);
  }, [weather.location.name]);

  async function handleCompare(e) {
    e.preventDefault();
    if (!cityA.trim() || !cityB.trim()) return;
    setComparing(true);
    setCompareErr("");
    try {
      const res = await fetch(
        `${API_BASE}/api/compare?cityA=${encodeURIComponent(cityA)}&cityB=${encodeURIComponent(cityB)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Comparison failed");
      setComparison(data);
    } catch (err) {
      setCompareErr(err.message);
    } finally {
      setComparing(false);
    }
  }

  // Temperature graph geometry
  const temps = weather.hourly.map((h) => toTemp(h.temp, unit));
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const span = Math.max(maxT - minT, 1);
  const padX = 28;
  const padTop = 30;
  const padBottom = 26;
  const width = 640;
  const height = 180;

  const points = weather.hourly.map((h, i) => {
    const t = toTemp(h.temp, unit);
    const x = padX + (i / Math.max(weather.hourly.length - 1, 1)) * (width - padX * 2);
    const y = padTop + (1 - (t - minT) / span) * (height - padTop - padBottom);
    return { x, y, t, label: formatHour(h.time) };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
    height - padBottom
  } L ${points[0].x.toFixed(1)} ${height - padBottom} Z`;

  // 7-day pattern analytics
  const avgHigh =
    weather.daily.reduce((s, d) => s + d.tempMax, 0) / weather.daily.length;
  const warmestDay = weather.daily.reduce((a, b) => (b.tempMax > a.tempMax ? b : a));
  const wettestDay = weather.daily.reduce((a, b) =>
    b.rainProbMax > a.rainProbMax ? b : a
  );
  const biggestSwing = weather.daily.reduce((a, b) =>
    b.tempMax - b.tempMin > a.tempMax - a.tempMin ? b : a
  );

  return (
    <div className="space-y-6">
      {/* Weather Pattern Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">7-Day Avg High</div>
          <div className="text-2xl font-bold text-white mt-1">
            {toTemp(avgHigh, unit)}°{unit}
          </div>
          <div className="text-xs text-sky-300 mt-1">{weather.location.name} trend</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Warmest Day</div>
          <div className="text-2xl font-bold text-white mt-1">
            {toTemp(warmestDay.tempMax, unit)}°{unit}
          </div>
          <div className="text-xs text-slate-400 mt-1">{formatDay(warmestDay.date, -1)}</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Peak Rain Risk</div>
          <div className="text-2xl font-bold text-sky-300 mt-1">
            {wettestDay.rainProbMax}%
          </div>
          <div className="text-xs text-slate-400 mt-1">{formatDay(wettestDay.date, -1)}</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Largest Day/Night Swing</div>
          <div className="text-2xl font-bold text-amber-300 mt-1">
            {Math.round(biggestSwing.tempMax - biggestSwing.tempMin)}°C gap
          </div>
          <div className="text-xs text-slate-400 mt-1">{formatDay(biggestSwing.date, -1)}</div>
        </div>
      </div>

      {/* Temperature Graph & Rainfall Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
            <TrendingUp className="w-4 h-4 text-sky-400" />
            12-Hour Temperature Graph (°{unit})
          </div>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 overflow-visible">
            <defs>
              <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#tempFill)" />
            <path d={linePath} fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            {points.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r="4" fill="#0ea5e9" stroke="#0f172a" strokeWidth="2" />
                <text
                  x={p.x}
                  y={p.y - 10}
                  textAnchor="middle"
                  className="fill-slate-200 text-[11px] font-medium"
                >
                  {p.t}°
                </text>
                {i % 2 === 0 && (
                  <text
                    x={p.x}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px]"
                  >
                    {p.label}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
            <CloudRain className="w-4 h-4 text-sky-400" />
            12-Hour Rainfall Probability Trend
          </div>
          <div className="h-48 flex items-end justify-between gap-2 pt-4">
            {weather.hourly.map((h) => (
              <div key={h.time} className="flex-1 flex flex-col items-center h-full justify-end">
                <span className="text-[10px] text-sky-300 mb-1">{h.rainProb}%</span>
                <div className="w-full bg-slate-800 rounded-t-md h-32 flex items-end overflow-hidden">
                  <div
                    style={{ height: `${Math.max(h.rainProb, 4)}%` }}
                    className="w-full bg-gradient-to-t from-sky-600 to-sky-400 rounded-t-md transition-all"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1.5 truncate">
                  {formatHour(h.time).replace(" ", "")}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-City Intelligence */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <ArrowLeftRight className="w-4 h-4 text-sky-400" />
          Multi-City Intelligence Comparison
        </div>

        <form onSubmit={handleCompare} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={cityA}
            onChange={(e) => setCityA(e.target.value)}
            placeholder="First city (e.g., Delhi)"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
          />
          <input
            type="text"
            value={cityB}
            onChange={(e) => setCityB(e.target.value)}
            placeholder="Second city (e.g., Mumbai)"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            disabled={comparing}
            className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-sm font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {comparing ? <Loader2 className="w-4 h-4 animate-spin" /> : "Compare"}
          </button>
        </form>

        {compareErr && <p className="text-sm text-rose-300">{compareErr}</p>}

        {comparison && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {[comparison.cityA, comparison.cityB].map((c, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-sm"
              >
                <div className="font-semibold text-white text-base">{c.city}</div>
                <div className="text-3xl font-bold text-sky-300">
                  {toTemp(c.temp, unit)}°{unit}{" "}
                  <span className="text-xs font-normal text-slate-400">
                    (Feels {toTemp(c.feelsLike, unit)}°{unit})
                  </span>
                </div>
                <div className="text-slate-300">{c.condition}</div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs text-slate-400">
                  <div>Rain Chance: <span className="text-sky-300">{c.todayRainProb}%</span></div>
                  <div>Humidity: <span className="text-slate-200">{c.humidity}%</span></div>
                  <div>Wind: <span className="text-slate-200">{c.windSpeed} km/h</span></div>
                  <div>
                    US AQI: <span className="text-slate-200">{c.usAqi ?? "N/A"} ({c.aqiCategory})</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full 7-Day Table */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <h2 className="text-sm font-semibold text-white mb-3">7-Day Detailed Forecast</h2>
        <div className="divide-y divide-slate-800">
          {weather.daily.map((day, idx) => (
            <div
              key={day.date}
              className="py-3 grid grid-cols-2 sm:grid-cols-5 items-center text-sm gap-2"
            >
              <span className="font-medium text-slate-200">{formatDay(day.date, idx)}</span>
              <span className="text-slate-400 truncate">{day.condition}</span>
              <span className="text-sky-300 text-xs flex items-center gap-1">
                <CloudRain className="w-3.5 h-3.5" /> Rain {day.rainProbMax}%
              </span>
              <span className="text-amber-300 text-xs">UV Max: {day.uvMax ?? "N/A"}</span>
              <span className="text-right font-medium">
                <span className="text-slate-400">{toTemp(day.tempMin, unit)}°</span>
                {" / "}
                <span className="text-white">{toTemp(day.tempMax, unit)}°{unit}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}