import { env } from "@/lib/env";

const PVWATTS = "https://developer.nrel.gov/api/pvwatts/v8.json";

/**
 * NREL PVWatts annual AC production estimate for a system. Free, works
 * globally via international solar resource datasets. Returns kWh AC / year.
 */
export async function pvwattsAnnualAcKwh(opts: {
  lat: number;
  lng: number;
  systemSizeKw: number;
  tilt?: number;
  azimuth?: number;
}): Promise<number> {
  const params = new URLSearchParams({
    api_key: env.nrelKey,
    system_capacity: String(opts.systemSizeKw),
    module_type: "1",
    losses: "14",
    array_type: "1",
    tilt: String(opts.tilt ?? Math.min(Math.abs(opts.lat), 25)),
    azimuth: String(opts.azimuth ?? 180),
    lat: String(opts.lat),
    lon: String(opts.lng),
    dataset: "intl",
  });
  const res = await fetch(`${PVWATTS}?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`PVWatts error ${res.status}`);
  const data = await res.json();
  const annual = data?.outputs?.ac_annual;
  if (typeof annual !== "number") {
    throw new Error("PVWatts returned no production estimate for this location.");
  }
  return annual;
}
