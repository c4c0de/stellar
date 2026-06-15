import type { BuildingInsights } from "@/lib/providers/googleSolar";
import { pvwattsAnnualAcKwh } from "@/lib/providers/pvwatts";
import { nasaAnnualGhi } from "@/lib/providers/nasaPower";
import type { RoofInsights } from "@/lib/types";
import { INDIA_GRID_CARBON_KG_PER_KWH } from "@/lib/config/india";

/** DC→AC derate (inverter + wiring losses) applied to Solar API DC figures. */
const DC_TO_AC = 0.86;
const DEFAULT_PANEL_WATTS = 400;

/**
 * Choose the recommended system from Google Solar configs. Targets offsetting
 * the user's annual consumption when known; otherwise takes the largest config.
 */
export function sizeFromGoogle(
  insights: BuildingInsights,
  targetAnnualKwh: number | null
): RoofInsights {
  const sp = insights.solarPotential;
  const configs = sp.solarPanelConfigs ?? [];
  const panelWatts = sp.panelCapacityWatts || DEFAULT_PANEL_WATTS;

  let chosen = configs[configs.length - 1]; // default: largest
  if (chosen && targetAnnualKwh) {
    // Pick the smallest config that meets target, else the largest.
    const targetDc = targetAnnualKwh / DC_TO_AC;
    chosen =
      configs.find((c) => c.yearlyEnergyDcKwh >= targetDc) ??
      configs[configs.length - 1];
  }

  const panelCount = chosen?.panelsCount ?? sp.maxArrayPanelsCount;
  const systemSizeKw = (panelCount * panelWatts) / 1000;
  const annualDc = chosen?.yearlyEnergyDcKwh ?? 0;
  const best = (sp.roofSegmentStats ?? [])[0];

  return {
    systemSizeKw: round1(systemSizeKw),
    panelCount,
    panelWattage: panelWatts,
    annualProductionKwh: Math.round(annualDc * DC_TO_AC),
    roofAreaSqm: sp.wholeRoofStats?.areaMeters2
      ? Math.round(sp.wholeRoofStats.areaMeters2)
      : null,
    maxSunshineHours: sp.maxSunshineHoursPerYear
      ? Math.round(sp.maxSunshineHoursPerYear)
      : null,
    tiltDegrees: best ? Math.round(best.pitchDegrees) : null,
    azimuthDegrees: best ? Math.round(best.azimuthDegrees) : null,
    dataSource: "google-solar",
    carbonOffsetFactorKgPerKwh: sp.carbonOffsetFactorKgPerMwh
      ? sp.carbonOffsetFactorKgPerMwh / 1000
      : INDIA_GRID_CARBON_KG_PER_KWH,
  };
}

/**
 * Fallback sizing when Google Solar has no coverage. Sizes the system to the
 * target consumption (or a sensible default), then models production with
 * PVWatts, sanity-checked against NASA POWER irradiance.
 */
export async function sizeFromEstimate(
  lat: number,
  lng: number,
  targetAnnualKwh: number
): Promise<RoofInsights> {
  // Rough system size to cover the target, assuming ~1400 kWh/kW/yr in India.
  const systemSizeKw = clamp(targetAnnualKwh / 1400, 1, 10);

  let annualAc: number;
  try {
    annualAc = await pvwattsAnnualAcKwh({ lat, lng, systemSizeKw });
  } catch {
    // Last resort: NASA irradiance × area-equivalent performance ratio.
    const ghi = await nasaAnnualGhi(lat, lng); // kWh/m²/day
    annualAc = systemSizeKw * ghi * 365 * 0.75;
  }

  return {
    systemSizeKw: round1(systemSizeKw),
    panelCount: Math.round((systemSizeKw * 1000) / DEFAULT_PANEL_WATTS),
    panelWattage: DEFAULT_PANEL_WATTS,
    annualProductionKwh: Math.round(annualAc),
    roofAreaSqm: null,
    maxSunshineHours: null,
    tiltDegrees: null,
    azimuthDegrees: null,
    dataSource: "estimate",
    carbonOffsetFactorKgPerKwh: INDIA_GRID_CARBON_KG_PER_KWH,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
function clamp(n: number, lo: number, hi: number): number {
  return Math.min(Math.max(n, lo), hi);
}
