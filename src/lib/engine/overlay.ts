import type { BuildingInsights } from "@/lib/providers/googleSolar";
import { latLngToPixel, type StaticMapSpec } from "@/lib/providers/mapsStatic";
import type { PanelOverlay, PanelPixel } from "@/lib/types";

const METERS_PER_DEG_LAT = 111320;

/**
 * Project Google Solar panel rectangles onto the static map image so the client
 * can draw an accurate overlay. Only the first `panelCount` panels (best-first)
 * are drawn to match the recommended configuration.
 */
export function buildOverlay(
  insights: BuildingInsights,
  spec: StaticMapSpec,
  panelCount: number
): PanelOverlay | null {
  const sp = insights.solarPotential;
  const panels = sp.solarPanels;
  if (!panels?.length) return null;

  const segs = sp.roofSegmentStats ?? [];
  const wM = sp.panelWidthMeters || 1.0;
  const hM = sp.panelHeightMeters || 1.7;
  const maxEnergy = Math.max(...panels.map((p) => p.yearlyEnergyDcKwh)) || 1;

  const chosen = panels.slice(0, Math.min(panelCount, panels.length));
  const out: PanelPixel[] = [];

  for (const panel of chosen) {
    const seg = segs[panel.segmentIndex ?? 0];
    const azimuthDeg = seg?.azimuthDegrees ?? 0;
    const theta = (azimuthDeg * Math.PI) / 180;

    // Effective half-dimensions (portrait by default; landscape swaps axes).
    const halfW = (panel.orientation === "LANDSCAPE" ? hM : wM) / 2;
    const halfH = (panel.orientation === "LANDSCAPE" ? wM : hM) / 2;

    const cosLat = Math.cos((panel.center.latitude * Math.PI) / 180);
    const corners = [
      [-halfW, -halfH],
      [halfW, -halfH],
      [halfW, halfH],
      [-halfW, halfH],
    ].map(([ox, oy]) => {
      // Rotate the rectangle to align with the roof azimuth.
      const ex = ox * Math.cos(theta) - oy * Math.sin(theta);
      const ny = ox * Math.sin(theta) + oy * Math.cos(theta);
      const lat = panel.center.latitude + ny / METERS_PER_DEG_LAT;
      const lng =
        panel.center.longitude + ex / (METERS_PER_DEG_LAT * cosLat);
      return latLngToPixel(lat, lng, spec);
    });

    out.push({
      points: corners,
      intensity: panel.yearlyEnergyDcKwh / maxEnergy,
    });
  }

  return {
    imageWidth: spec.sizePx,
    imageHeight: spec.sizePx,
    panels: out,
    panelCount: chosen.length,
  };
}
