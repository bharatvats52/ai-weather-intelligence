import { useState } from "react";
import { Map, CloudRain, Wind, Thermometer, Cloud, Gauge } from "lucide-react";

const LAYERS = [
  { id: "rain", label: "Rain & Radar", icon: CloudRain },
  { id: "wind", label: "Wind", icon: Wind },
  { id: "temp", label: "Temperature", icon: Thermometer },
  { id: "clouds", label: "Clouds", icon: Cloud },
  { id: "pressure", label: "Pressure", icon: Gauge },
];

export default function WeatherMap({ location }) {
  const [layer, setLayer] = useState("rain");
  const { latitude, longitude, name, country } = location;

  const mapUrl = `https://embed.windy.com/embed2.html?lat=${latitude}&lon=${longitude}&detailLat=${latitude}&detailLon=${longitude}&width=650&height=520&zoom=8&level=surface&overlay=${layer}&product=ecmwf&menu=&message=true&marker=true&calendar=now&pressure=&type=map&location=coordinates&detail=&metricWind=km%2Fh&metricTemp=%C2%B0C&radarRange=-1`;

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Interactive Weather Radar — {name}, {country}
            </h2>
            <p className="text-xs text-slate-400">
              Coordinates: {latitude.toFixed(2)}°, {longitude.toFixed(2)}°
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {LAYERS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setLayer(id)}
              className={`text-xs px-3 py-1.5 rounded-xl border flex items-center gap-1.5 transition cursor-pointer ${
                layer === id
                  ? "bg-sky-600 border-sky-500 text-white font-medium"
                  : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 h-[560px]">
        <iframe
          title="Interactive Weather Map"
          src={mapUrl}
          className="w-full h-full border-0"
          loading="lazy"
        />
      </div>
    </div>
  );
}