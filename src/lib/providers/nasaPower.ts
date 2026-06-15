const NASA_POWER =
  "https://power.larc.nasa.gov/api/temporal/climatology/point";

/**
 * NASA POWER annual-average global horizontal irradiance (GHI) in kWh/m²/day.
 * Free, no API key. Used as a last-resort sanity check / fallback for solar
 * resource when PVWatts is unavailable.
 */
export async function nasaAnnualGhi(lat: number, lng: number): Promise<number> {
  const params = new URLSearchParams({
    parameters: "ALLSKY_SFC_SW_DWN",
    community: "RE",
    longitude: lng.toFixed(4),
    latitude: lat.toFixed(4),
    format: "JSON",
  });
  const res = await fetch(`${NASA_POWER}?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`NASA POWER error ${res.status}`);
  const data = await res.json();
  const monthly = data?.properties?.parameter?.ALLSKY_SFC_SW_DWN;
  const annual = monthly?.ANN;
  if (typeof annual !== "number") throw new Error("NASA POWER returned no irradiance data.");
  return annual; // kWh/m²/day
}
