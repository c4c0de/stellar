import { randomUUID } from "crypto";
import {
  DEFAULT_MONTHLY_CONSUMPTION_KWH,
  ksebMonthlyBill,
  REGION_LABEL,
  TARIFF_NAME,
} from "@/lib/config/india";
import { buildingInsights, SolarCoverageError } from "@/lib/providers/googleSolar";
import type { StaticMapSpec } from "@/lib/providers/mapsStatic";
import type { GeocodeResult, SolarReport } from "@/lib/types";
import { computeCost } from "./cost";
import { buildOverlay } from "./overlay";
import { computeSavings } from "./savings";
import { sizeFromEstimate, sizeFromGoogle } from "./sizing";

const MAP_ZOOM = 20;
const MAP_SIZE = 640;

export interface ReportInput {
  geocode: GeocodeResult;
  monthlyConsumptionKwh?: number;
  monthlyBillInr?: number;
}

/** Invert the KSEB tariff to approximate monthly units from a bill amount. */
function unitsFromBill(billInr: number): number {
  let lo = 0;
  let hi = 2000;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ksebMonthlyBill(mid) < billInr) lo = mid;
    else hi = mid;
  }
  return Math.round((lo + hi) / 2);
}

export async function buildReport(input: ReportInput): Promise<SolarReport> {
  const { geocode } = input;

  const consumption =
    input.monthlyConsumptionKwh ??
    (input.monthlyBillInr ? unitsFromBill(input.monthlyBillInr) : null);
  const monthlyConsumption = consumption ?? DEFAULT_MONTHLY_CONSUMPTION_KWH;
  const targetAnnual = monthlyConsumption * 12;

  const spec: StaticMapSpec = {
    lat: geocode.lat,
    lng: geocode.lng,
    zoom: MAP_ZOOM,
    sizePx: MAP_SIZE,
  };

  const notes: string[] = [];
  let roof;
  let overlay = null;

  try {
    const insights = await buildingInsights(geocode.lat, geocode.lng);
    roof = sizeFromGoogle(insights, targetAnnual);
    overlay = buildOverlay(insights, spec, roof.panelCount);
    if (insights.imageryQuality === "BASE") {
      notes.push(
        "Roof data is from Google's expanded-coverage model (lower resolution); treat layout as indicative."
      );
    }
  } catch (err) {
    if (!(err instanceof SolarCoverageError)) throw err;
    notes.push(
      "Google Solar has no rooftop data here yet — figures are modelled from PVWatts/NASA solar-resource data for your location."
    );
    roof = await sizeFromEstimate(geocode.lat, geocode.lng, targetAnnual);
  }

  const savings = computeSavings(roof, monthlyConsumption);
  const cost = computeCost(roof.systemSizeKw, savings);

  return {
    id: randomUUID(),
    geocode,
    roof,
    savings,
    cost,
    overlay,
    render: {
      satelliteUrl: `/api/satellite?lat=${geocode.lat}&lng=${geocode.lng}&zoom=${MAP_ZOOM}&size=${MAP_SIZE}`,
      mapCenter: { lat: geocode.lat, lng: geocode.lng },
      mapZoom: MAP_ZOOM,
      mapSizePx: MAP_SIZE,
    },
    assumptions: {
      region: REGION_LABEL,
      tariffName: TARIFF_NAME,
      consumptionSource: consumption ? "user" : "default",
      notes,
    },
    generatedAt: new Date().toISOString(),
  };
}
