import FormattedText from "./FormattedText";
import { useState, useRef, useEffect } from "react";
import { Bot, Send, User, Wrench, Loader2, Mic, MicOff } from "lucide-react";

const API_BASE =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000"
    : "";

const QUICK_PROMPTS = [
  "Will it rain in the next 12 hours?",
  "What should I wear today?",
  "Plan the best time for outdoor activities today",
  "Compare weather in Delhi and Bengaluru",
];

export default function AiChat({ activeCity, fullScreen = false }) {
  const [messages, setMessages] = useState([
    {
      role: "model",
      text: `Hi! I'm your AI Weather Intelligence Agent. Ask me in natural language about ${
        activeCity || "your city"
      }—outfits, rain timing, outdoor planning, AQI safety, or comparing cities.`,
      toolsUsed: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  function toggleVoice() {
    if (!SpeechRecognition) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput(transcript);
        sendMessage(transcript);
      }
    };
    recognitionRef.current = recognition;
    recognition.start();
  }

  async function sendMessage(textToSend) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg = { role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/agent/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          activeCity: activeCity || "Delhi",
          history: messages.map(({ role, text }) => ({ role, text })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to get AI response");

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: data.reply,
          toolsUsed: data.toolsUsed || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "model", text: `Error: ${err.message}`, toolsUsed: [] },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <section
      className={`flex flex-col ${
        fullScreen ? "h-[calc(100vh-190px)] min-h-[540px]" : "h-[600px]"
      } rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden`}
    >
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-500/15 text-sky-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-semibold text-white text-sm">AI Weather Agent</h2>
            <p className="text-xs text-slate-400">
              Grounded in live Open-Meteo data • Context:{" "}
              <span className="text-sky-300">{activeCity || "Delhi"}</span>
            </p>
          </div>
        </div>
        {listening && (
          <span className="text-xs px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
            Listening...
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "model" && (
              <div className="w-7 h-7 rounded-full bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-sky-600 text-white rounded-br-sm"
                  : "bg-slate-800 text-slate-100 rounded-bl-sm border border-slate-700/70"
              }`}
            >
              {msg.role === "model" ? <FormattedText text={msg.text} /> : msg.text}

              {msg.toolsUsed?.length > 0 && (
                <div className="mt-2 pt-2 border-t border-slate-700 flex flex-wrap gap-1.5">
                  {msg.toolsUsed.map((tool) => (
                    <span
                      key={tool}
                      className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-900 text-sky-300 border border-slate-700"
                    >
                      <Wrench className="w-3 h-3" />
                      {tool}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {msg.role === "user" && (
              <div className="w-7 h-7 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
            Calling weather tools and analyzing forecast...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="px-3 pt-2 pb-1 flex flex-wrap gap-1.5 border-t border-slate-800/80 bg-slate-950/40">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(q)}
            className="text-xs px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-3 flex gap-2 bg-slate-950/60">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about rain, outfits, outdoor plans, or compare cities..."
          className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
        />
        {SpeechRecognition && (
          <button
            type="button"
            onClick={toggleVoice}
            title="Voice Weather Assistant"
            className={`px-3 py-2 rounded-xl border text-sm transition cursor-pointer ${
              listening
                ? "bg-rose-600 border-rose-500 text-white"
                : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        )}
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-sm font-medium flex items-center gap-1.5 transition cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </section>
  );
}