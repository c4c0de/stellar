import type { SolarReport } from "@/lib/types";

export type SolarRating = "Excellent" | "Good" | "Fair" | "Low";

export interface SolarScore {
  score: number; // 0–100
  rating: SolarRating;
}

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

/**
 * A 0–100 "Solar Score" ranking how attractive a rooftop is as a prospect:
 * generation yield per kW, installable size, and monthly savings, with a small
 * bonus for high-confidence (measured) roof data over modelled estimates.
 */
export function solarScore(report: SolarReport): SolarScore {
  const { roof, savings } = report;
  const perKw = roof.systemSizeKw > 0 ? roof.annualProductionKwh / roof.systemSizeKw : 0;

  const yieldF = clamp01((perKw - 1000) / 600); // 1000→0, 1600→1 kWh/kW/yr
  const sizeF = clamp01(roof.systemSizeKw / 5); // up to ~5 kW
  const saveF = clamp01(savings.monthlySavingsInr / 3000); // up to ₹3,000/mo
  const dataBonus = roof.dataSource === "google-solar" ? 1 : 0.6;

  const raw = (0.45 * yieldF + 0.3 * sizeF + 0.25 * saveF) * dataBonus;
  const score = Math.round(raw * 100);

  const rating: SolarRating =
    score >= 75 ? "Excellent" : score >= 55 ? "Good" : score >= 35 ? "Fair" : "Low";

  return { score, rating };
}
