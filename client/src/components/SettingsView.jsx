import { useState } from "react";
import { Settings, Plus, X, Bell, Sliders } from "lucide-react";

export default function SettingsView({ settings, onUpdateSettings }) {
  const [newCity, setNewCity] = useState("");

  function addFavorite(e) {
    e.preventDefault();
    const trimmed = newCity.trim();
    if (!trimmed) return;
    if (!settings.favorites.includes(trimmed)) {
      onUpdateSettings({
        ...settings,
        favorites: [...settings.favorites, trimmed],
      });
    }
    setNewCity("");
  }

  function removeFavorite(city) {
    onUpdateSettings({
      ...settings,
      favorites: settings.favorites.filter((c) => c !== city),
    });
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-white text-sm">
          <Sliders className="w-4 h-4 text-sky-400" />
          Display Units & Default Location
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Temperature Unit</label>
            <div className="flex gap-2">
              {["C", "F"].map((u) => (
                <button
                  key={u}
                  onClick={() => onUpdateSettings({ ...settings, unit: u })}
                  className={`flex-1 py-2 rounded-xl text-sm border cursor-pointer ${
                    settings.unit === u
                      ? "bg-sky-600 border-sky-500 text-white font-medium"
                      : "bg-slate-950 border-slate-800 text-slate-300"
                  }`}
                >
                  °{u} ({u === "C" ? "Celsius" : "Fahrenheit"})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Wind Speed Unit</label>
            <div className="flex gap-2">
              {[
                { id: "kmh", label: "km/h" },
                { id: "mph", label: "mph" },
              ].map((w) => (
                <button
                  key={w.id}
                  onClick={() => onUpdateSettings({ ...settings, windUnit: w.id })}
                  className={`flex-1 py-2 rounded-xl text-sm border cursor-pointer ${
                    settings.windUnit === w.id
                      ? "bg-sky-600 border-sky-500 text-white font-medium"
                      : "bg-slate-950 border-slate-800 text-slate-300"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Default Startup City</label>
          <input
            type="text"
            value={settings.defaultCity}
            onChange={(e) => onUpdateSettings({ ...settings, defaultCity: e.target.value })}
            className="w-full sm:w-72 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-white text-sm">
          <Settings className="w-4 h-4 text-sky-400" />
          Saved Favorite Cities
        </div>

        <form onSubmit={addFavorite} className="flex gap-2">
          <input
            type="text"
            value={newCity}
            onChange={(e) => setNewCity(e.target.value)}
            placeholder="Add a favorite city (e.g., Noida, Pune, Paris)..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {settings.favorites.map((city) => (
            <span
              key={city}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-slate-950 border border-slate-800 text-slate-200"
            >
              {city}
              <button
                onClick={() => removeFavorite(city)}
                className="text-slate-400 hover:text-rose-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-white text-sm">
          <Bell className="w-4 h-4 text-amber-400" />
          Smart Weather Alert Thresholds
        </div>

        <div className="space-y-3 text-sm">
          <label className="flex items-center justify-between gap-4">
            <span className="text-slate-300">
              Rain Warning Threshold: <strong className="text-sky-300">{settings.rainThreshold}%</strong>
            </span>
            <input
              type="range"
              min="20"
              max="90"
              step="5"
              value={settings.rainThreshold}
              onChange={(e) =>
                onUpdateSettings({ ...settings, rainThreshold: Number(e.target.value) })
              }
              className="w-44 accent-sky-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4">
            <span className="text-slate-300">
              Air Quality Warning (US AQI): <strong className="text-amber-300">{settings.aqiThreshold}</strong>
            </span>
            <input
              type="range"
              min="50"
              max="250"
              step="10"
              value={settings.aqiThreshold}
              onChange={(e) =>
                onUpdateSettings({ ...settings, aqiThreshold: Number(e.target.value) })
              }
              className="w-44 accent-amber-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4">
            <span className="text-slate-300">
              High UV Warning Index: <strong className="text-orange-300">{settings.uvThreshold}</strong>
            </span>
            <input
              type="range"
              min="3"
              max="11"
              step="1"
              value={settings.uvThreshold}
              onChange={(e) =>
                onUpdateSettings({ ...settings, uvThreshold: Number(e.target.value) })
              }
              className="w-44 accent-orange-500"
            />
          </label>
        </div>
      </div>
    </div>
  );
}