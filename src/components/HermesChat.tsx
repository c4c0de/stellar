"use client";

import { useEffect, useRef, useState } from "react";

interface Msg {
  role: "user" | "model";
  text: string;
}

const DEFAULT_SUGGESTIONS = [
  "Can this run 2 ACs?",
  "What would the EMI be?",
  "Should I add a battery?",
  "മലയാളത്തിൽ പറയാമോ?",
];

export function HermesChat({
  reportId,
  mode,
  suggestions = DEFAULT_SUGGESTIONS,
  placeholder = "Ask Hermes about your solar…",
}: {
  reportId: string;
  mode?: "advisor" | "owner";
  suggestions?: string[];
  placeholder?: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setInput("");
    setError(null);
    const next = [...messages, { role: "user" as const, text: q }];
    setMessages(next);
    setLoading(true);
    try {
      const res = await fetch("/api/hermes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, mode, messages: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Hermes failed.");
      setMessages((m) => [...m, { role: "model", text: data.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hermes failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass rounded-3xl overflow-hidden no-print">
      <div className="flex items-center gap-3 p-4 border-b border-white/10">
        <div className="solar-bg text-space w-9 h-9 rounded-xl grid place-items-center font-bold">
          H
        </div>
        <div>
          <p className="font-semibold leading-tight">Ask Hermes</p>
          <p className="text-xs text-muted">Your solar advisor · English · മലയാളം · हिन्दी</p>
        </div>
      </div>

      <div ref={scrollRef} className="max-h-96 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-sm text-muted">
            Hi! I know everything about this roof&apos;s solar report. Ask me about
            savings, costs, batteries, EMIs — anything.
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                m.role === "user"
                  ? "solar-bg text-space font-medium"
                  : "bg-white/5 border border-white/10"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3">
              <span className="inline-flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-muted animate-pulse-soft" />
                <span className="w-1.5 h-1.5 rounded-full bg-muted animate-pulse-soft [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-muted animate-pulse-soft [animation-delay:0.4s]" />
              </span>
            </div>
          </div>
        )}
      </div>

      {messages.length === 0 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="glass rounded-full px-3 py-1.5 text-xs hover:bg-white/10 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && <p className="px-4 text-xs text-solar-3">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex gap-2 p-3 border-t border-white/10"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-transparent px-3 py-2 outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="solar-bg text-space font-semibold rounded-xl px-4 py-2 disabled:opacity-50 transition-transform hover:scale-[1.03] active:scale-95"
        >
          Send
        </button>
      </form>
    </div>
  );
}
