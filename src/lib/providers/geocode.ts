import { env } from "@/lib/env";
import type { GeocodeResult } from "@/lib/types";

const GOOGLE_GEOCODE = "https://maps.googleapis.com/maps/api/geocode/json";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";

/** Resolve a free-text address to coordinates. Google first, OSM fallback. */
export async function geocode(address: string): Promise<GeocodeResult> {
  if (env.googleMapsKey) {
    const url = `${GOOGLE_GEOCODE}?address=${encodeURIComponent(
      address
    )}&region=in&key=${env.googleMapsKey}`;
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.status === "OK" && data.results?.length) {
        const r = data.results[0];
        return {
          lat: r.geometry.location.lat,
          lng: r.geometry.location.lng,
          formattedAddress: r.formatted_address,
          source: "google",
        };
      }
      if (data.status !== "ZERO_RESULTS") {
        throw new Error(`Geocoding failed: ${data.status} ${data.error_message ?? ""}`);
      }
    }
  }

  // Free OpenStreetMap fallback (requires a descriptive User-Agent).
  const url = `${NOMINATIM}?q=${encodeURIComponent(address)}&format=json&limit=1&countrycodes=in`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Stellar-Solar/1.0 (solar report app)" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Address lookup is unavailable right now.");
  const data = await res.json();
  if (!data?.length) throw new Error("We couldn't find that address. Try adding city + PIN code.");
  return {
    lat: Number(data[0].lat),
    lng: Number(data[0].lon),
    formattedAddress: data[0].display_name,
    source: "nominatim",
  };
}
