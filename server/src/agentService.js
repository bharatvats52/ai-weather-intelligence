import { GoogleGenAI, Type } from "@google/genai";
import { getWeatherBundle, compareCities } from "./weatherService.js";

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in server/.env");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

const WEATHER_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "get_weather_report",
        description:
          "Get complete live weather for a city in one call: current conditions, next 12 hours, multi-day forecast, air quality (US AQI, PM2.5, UV), and alerts.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            city: { type: Type.STRING, description: "City name, e.g. Delhi or London" },
            days: {
              type: Type.NUMBER,
              description: "Number of forecast days (1 to 7). Defaults to 3.",
            },
          },
          required: ["city"],
        },
      },
      {
        name: "compare_cities",
        description:
          "Compare live weather, rain probability, and air quality between two cities side by side.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            city_a: { type: Type.STRING, description: "First city name" },
            city_b: { type: Type.STRING, description: "Second city name" },
          },
          required: ["city_a", "city_b"],
        },
      },
    ],
  },
];

async function executeTool(name, args) {
  switch (name) {
    case "get_weather_report": {
      const data = await getWeatherBundle(args.city);
      const count = Math.min(Math.max(Number(args.days) || 3, 1), 7);
      return {
        location: `${data.location.name}, ${data.location.country}`,
        current: data.current,
        airQuality: data.airQuality,
        alerts: data.alerts,
        hourlyNext12h: data.hourly,
        daily: data.daily.slice(0, count),
      };
    }
    case "compare_cities": {
      return await compareCities(args.city_a, args.city_b);
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

export async function runWeatherAgent({ message, history = [], activeCity = "Delhi" }) {
  const ai = getClient();

  const systemInstruction = `You are the AI Weather Intelligence Agent.
Rules:
1. Never invent weather numbers. Call get_weather_report or compare_cities to fetch live data.
2. If the user doesn't specify a city, use "${activeCity}".
3. Explain what the weather MEANS and what to DO (outfits, umbrella, outdoor timing, AQI/UV safety).
4. Be concise and direct—aim for under 120 words using brief bullets (or one compact Markdown table for city comparisons).`;

  const sanitizedHistory = history
    .filter((item) => item?.text && (item.role === "user" || item.role === "model"))
    .slice(-8)
    .map((item) => ({
      role: item.role,
      parts: [{ text: item.text }],
    }));

  while (sanitizedHistory.length > 0 && sanitizedHistory[0].role !== "user") {
    sanitizedHistory.shift();
  }

  const contents = [
    ...sanitizedHistory,
    { role: "user", parts: [{ text: message }] },
  ];

  const toolsUsed = new Set();

  for (let step = 0; step < 4; step++) {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents,
      config: { systemInstruction, tools: WEATHER_TOOLS },
    });

    const calls = response.functionCalls;
    if (!calls || calls.length === 0) {
      return {
        reply: response.text || "I checked the forecast, but couldn't form a response.",
        toolsUsed: Array.from(toolsUsed),
      };
    }

    if (response.candidates?.[0]?.content) {
      contents.push(response.candidates[0].content);
    }

    const responseParts = await Promise.all(
      calls.map(async (call) => {
        toolsUsed.add(call.name);
        try {
          const result = await executeTool(call.name, call.args || {});
          return {
            functionResponse: { name: call.name, response: { output: result } },
          };
        } catch (err) {
          return {
            functionResponse: { name: call.name, response: { error: err.message } },
          };
        }
      })
    );

    contents.push({ role: "user", parts: responseParts });
  }

  return {
    reply: "I fetched the live weather data, but couldn't finish formatting. Please ask again.",
    toolsUsed: Array.from(toolsUsed),
  };
}

export async function generateDailyBrief(weatherData) {
  const ai = getClient();

  const prompt = `Act as an AI Daily Weather Planner and Clothing Assistant for ${weatherData.location.name}, ${weatherData.location.country}.
Use ONLY this live data:
${JSON.stringify({
  current: weatherData.current,
  airQuality: weatherData.airQuality,
  today: weatherData.daily[0],
  next12Hours: weatherData.hourly,
})}

Return 4 short, actionable bullet points:
- **AI Clothing Assistant:** exact outfit & accessories
- **Best Outdoor Window:** best hours today for outdoor plans
- **Activity & Trip Advice:** what fits today's conditions
- **Smart Precaution:** key rain, UV, heat, or AQI risk
Keep total response under 100 words.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
  });

  return response.text;
}