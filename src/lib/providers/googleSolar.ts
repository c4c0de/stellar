import { requireGoogleSolar } from "@/lib/env";

const BUILDING_INSIGHTS =
  "https://solar.googleapis.com/v1/buildingInsights:findClosest";

export class SolarCoverageError extends Error {
  constructor() {
    super("No Google Solar coverage for this location.");
    this.name = "SolarCoverageError";
  }
}

export interface SolarPanel {
  center: { latitude: number; longitude: number };
  orientation: "LANDSCAPE" | "PORTRAIT";
  yearlyEnergyDcKwh: number;
  segmentIndex?: number;
}

export interface SolarPanelConfig {
  panelsCount: number;
  yearlyEnergyDcKwh: number;
}

export interface BuildingInsights {
  center: { latitude: number; longitude: number };
  imageryQuality: "HIGH" | "MEDIUM" | "LOW" | "BASE";
  solarPotential: {
    maxArrayPanelsCount: number;
    maxArrayAreaMeters2: number;
    maxSunshineHoursPerYear: number;
    carbonOffsetFactorKgPerMwh: number;
    panelCapacityWatts: number;
    panelHeightMeters: number;
    panelWidthMeters: number;
    panelLifetimeYears: number;
    wholeRoofStats: { areaMeters2: number };
    roofSegmentStats?: {
      pitchDegrees: number;
      azimuthDegrees: number;
      stats: { areaMeters2: number };
    }[];
    solarPanelConfigs?: SolarPanelConfig[];
    solarPanels?: SolarPanel[];
  };
}

/**
 * Fetch rooftop solar insights for a coordinate. Uses the experimental
 * EXPANDED_COVERAGE program (requiredQuality=BASE) so India rooftops resolve.
 * Throws SolarCoverageError when Google has no data for the point.
 */
export async function buildingInsights(
  lat: number,
  lng: number
): Promise<BuildingInsights> {
  const key = requireGoogleSolar();
  const params = new URLSearchParams({
    "location.latitude": lat.toFixed(7),
    "location.longitude": lng.toFixed(7),
    requiredQuality: "BASE",
    experiments: "EXPANDED_COVERAGE",
    key,
  });
  const res = await fetch(`${BUILDING_INSIGHTS}?${params}`, { cache: "no-store" });

  if (res.status === 404) throw new SolarCoverageError();
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Solar API error ${res.status}: ${body.slice(0, 200)}`);
  }
  return (await res.json()) as BuildingInsights;
}
