const weatherCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const WMO_CODES = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Severe thunderstorm with hail",
};

export function decodeWeatherCode(code) {
  return WMO_CODES[code] ?? "Variable conditions";
}

function getAqiCategory(aqi) {
  if (aqi == null) return "Unavailable";
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

export async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city.trim()
  )}&count=1&language=en&format=json`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to reach geocoding service");

  const data = await res.json();
  const match = data.results?.[0];
  if (!match) throw new Error(`City "${city}" not found`);

  return {
    name: match.name,
    region: match.admin1 || "",
    country: match.country || "",
    latitude: match.latitude,
    longitude: match.longitude,
    timezone: match.timezone || "auto",
  };
}

export async function getWeatherBundle(city) {
  const cacheKey = city.trim().toLowerCase();
  const cached = weatherCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const location = await geocodeCity(city);
  const { latitude, longitude } = location;

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max` +
    `&timezone=auto&forecast_days=7`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}` +
    `&current=us_aqi,pm2_5,pm10,uv_index&timezone=auto`;

  const [forecastRes, aqiRes] = await Promise.all([
    fetch(forecastUrl),
    fetch(aqiUrl),
  ]);

  if (!forecastRes.ok) throw new Error("Failed to fetch weather forecast");

  const forecast = await forecastRes.json();
  const aqiData = aqiRes.ok ? await aqiRes.json() : { current: {} };

  const currentHourPrefix = forecast.current.time.slice(0, 13);
  const startIdx = Math.max(
    0,
    forecast.hourly.time.findIndex((t) => t.startsWith(currentHourPrefix))
  );

  const hourly = forecast.hourly.time
    .slice(startIdx, startIdx + 12)
    .map((time, idx) => {
      const i = startIdx + idx;
      return {
        time,
        temp: forecast.hourly.temperature_2m[i],
        rainProb: forecast.hourly.precipitation_probability[i] ?? 0,
        condition: decodeWeatherCode(forecast.hourly.weather_code[i]),
      };
    });

  const daily = forecast.daily.time.map((date, i) => ({
    date,
    condition: decodeWeatherCode(forecast.daily.weather_code[i]),
    tempMax: forecast.daily.temperature_2m_max[i],
    tempMin: forecast.daily.temperature_2m_min[i],
    sunrise: forecast.daily.sunrise[i],
    sunset: forecast.daily.sunset[i],
    uvMax: forecast.daily.uv_index_max[i],
    rainProbMax: forecast.daily.precipitation_probability_max[i] ?? 0,
  }));

  const current = {
    time: forecast.current.time,
    temp: forecast.current.temperature_2m,
    feelsLike: forecast.current.apparent_temperature,
    humidity: forecast.current.relative_humidity_2m,
    windSpeed: forecast.current.wind_speed_10m,
    precipitation: forecast.current.precipitation,
    isDay: forecast.current.is_day === 1,
    condition: decodeWeatherCode(forecast.current.weather_code),
  };

  const airQuality = {
    usAqi: aqiData.current?.us_aqi ?? null,
    category: getAqiCategory(aqiData.current?.us_aqi),
    pm25: aqiData.current?.pm2_5 ?? null,
    pm10: aqiData.current?.pm10 ?? null,
    uvIndex: aqiData.current?.uv_index ?? daily[0]?.uvMax ?? null,
  };

  const alerts = [];
  const maxNext12hRain = Math.max(...hourly.map((h) => h.rainProb), 0);
  if (maxNext12hRain >= 50) {
    alerts.push(`High rain chance (${maxNext12hRain}%) over the next 12 hours — carry an umbrella.`);
  }
  if (airQuality.usAqi != null && airQuality.usAqi >= 150) {
    alerts.push(`Poor air quality (US AQI ${airQuality.usAqi} - ${airQuality.category}) — limit outdoor exertion.`);
  }
  if (daily[0]?.uvMax >= 7) {
    alerts.push(`High UV index today (${daily[0].uvMax}) — use sunscreen and sunglasses between 11 AM and 3 PM.`);
  }
  if (current.temp >= 38) {
    alerts.push(`Extreme heat (${current.temp}°C) — stay hydrated and avoid direct midday sun.`);
  } else if (current.temp <= 6) {
    alerts.push(`Cold conditions (${current.temp}°C) — wear warm layered clothing.`);
  }

  const result = {
    location: {
      ...location,
      timezone: forecast.timezone || location.timezone,
    },
    current,
    airQuality,
    hourly,
    daily,
    alerts,
  };

  weatherCache.set(cacheKey, { ts: Date.now(), data: result });
  return result;
}

export async function compareCities(cityA, cityB) {
  const [a, b] = await Promise.all([
    getWeatherBundle(cityA),
    getWeatherBundle(cityB),
  ]);

  const summarize = (w) => ({
    city: `${w.location.name}, ${w.location.country}`,
    temp: w.current.temp,
    feelsLike: w.current.feelsLike,
    condition: w.current.condition,
    humidity: w.current.humidity,
    windSpeed: w.current.windSpeed,
    usAqi: w.airQuality.usAqi,
    aqiCategory: w.airQuality.category,
    todayHigh: w.daily[0]?.tempMax,
    todayLow: w.daily[0]?.tempMin,
    todayRainProb: w.daily[0]?.rainProbMax,
  });

  return { cityA: summarize(a), cityB: summarize(b) };
}