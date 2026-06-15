"use client";

import { useState } from "react";
import type { PanelOverlay, RenderImages } from "@/lib/types";

type Tab = "layout" | "satellite" | "ai";

export function RoofRender({
  render,
  overlay,
  panelCount,
  systemSizeKw,
}: {
  render: RenderImages;
  overlay: PanelOverlay | null;
  panelCount: number;
  systemSizeKw: number;
}) {
  const [tab, setTab] = useState<Tab>(overlay ? "layout" : "satellite");
  const [aiUrl, setAiUrl] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  async function loadAi() {
    setTab("ai");
    if (aiUrl || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: render.mapCenter.lat,
          lng: render.mapCenter.lng,
          zoom: render.mapZoom,
          size: render.mapSizePx,
          panelCount,
          systemSizeKw,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Render failed.");
      setAiUrl(data.dataUrl);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Render failed.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="glass rounded-3xl overflow-hidden">
      <div className="flex gap-1 p-2 border-b border-white/10 text-sm no-print">
        {overlay && <TabBtn active={tab === "layout"} onClick={() => setTab("layout")}>Panel layout</TabBtn>}
        <TabBtn active={tab === "satellite"} onClick={() => setTab("satellite")}>Satellite</TabBtn>
        <TabBtn active={tab === "ai"} onClick={loadAi}>✨ AI render</TabBtn>
      </div>

      <div className="relative aspect-square bg-space-2">
        {/* Base satellite image (used by layout + satellite tabs) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={render.satelliteUrl}
          alt="Satellite view of roof"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {tab === "layout" && overlay && (
          <svg
            viewBox={`0 0 ${overlay.imageWidth} ${overlay.imageHeight}`}
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="xMidYMid slice"
          >
            {overlay.panels.map((p, i) => (
              <polygon
                key={i}
                points={p.points.map((pt) => `${pt.x},${pt.y}`).join(" ")}
                fill={`rgba(${255}, ${Math.round(120 + 80 * p.intensity)}, 20, 0.78)`}
                stroke="rgba(10,12,22,0.9)"
                strokeWidth={0.6}
              />
            ))}
          </svg>
        )}

        {tab === "ai" && (
          <div className="absolute inset-0">
            {aiLoading && (
              <div className="absolute inset-0 grid place-items-center bg-space/70">
                <div className="text-center">
                  <div className="mx-auto w-10 h-10 rounded-full border-2 border-white/20 border-t-[var(--color-solar-2)] animate-spin-slow" />
                  <p className="mt-3 text-sm text-muted">Painting panels onto your roof…</p>
                </div>
              </div>
            )}
            {aiUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={aiUrl} alt="AI render of home with solar" className="absolute inset-0 w-full h-full object-cover" />
            )}
            {aiError && (
              <div className="absolute inset-0 grid place-items-center bg-space/80 p-6 text-center">
                <p className="text-sm text-muted">{aiError}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-4 py-3 text-xs text-muted">
        {tab === "layout" && overlay
          ? `${overlay.panelCount} panels mapped from Google Solar rooftop data.`
          : tab === "ai"
            ? "AI visualization — for illustration; actual layout follows the panel-layout tab."
            : "Live satellite imagery for your address."}
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg transition-colors ${
        active ? "solar-bg text-space font-semibold" : "text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
