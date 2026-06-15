import { requireGoogleMaps } from "@/lib/env";

const AUTOCOMPLETE = "https://places.googleapis.com/v1/places:autocomplete";
const DETAILS = "https://places.googleapis.com/v1/places";
const REVERSE = "https://maps.googleapis.com/maps/api/geocode/json";

export interface Suggestion {
  placeId: string;
  primary: string;
  secondary: string;
}

/** Places Autocomplete (New), biased to India. Server-side; key never leaks. */
export async function autocomplete(input: string): Promise<Suggestion[]> {
  const key = requireGoogleMaps();
  const res = await fetch(AUTOCOMPLETE, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
    body: JSON.stringify({ input, includedRegionCodes: ["in"] }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Autocomplete error ${res.status}`);
  const data = await res.json();
  return (data.suggestions ?? [])
    .filter((s: Record<string, unknown>) => s.placePrediction)
    .map((s: { placePrediction: Record<string, unknown> }) => {
      const p = s.placePrediction as {
        placeId: string;
        structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } };
        text?: { text: string };
      };
      return {
        placeId: p.placeId,
        primary: p.structuredFormat?.mainText?.text ?? p.text?.text ?? "",
        secondary: p.structuredFormat?.secondaryText?.text ?? "",
      };
    });
}

export interface PlaceLocation {
  lat: number;
  lng: number;
  formattedAddress: string;
}

/** Resolve a placeId to coordinates + formatted address. */
export async function placeDetails(placeId: string): Promise<PlaceLocation> {
  const key = requireGoogleMaps();
  const res = await fetch(`${DETAILS}/${encodeURIComponent(placeId)}`, {
    headers: {
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "location,formattedAddress",
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Place details error ${res.status}`);
  const data = await res.json();
  if (!data.location) throw new Error("No location for that place.");
  return {
    lat: data.location.latitude,
    lng: data.location.longitude,
    formattedAddress: data.formattedAddress ?? "",
  };
}

/** Reverse geocode a coordinate to a human address (for pin drag / geolocation). */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const key = requireGoogleMaps();
  const res = await fetch(
    `${REVERSE}?latlng=${lat},${lng}&result_type=street_address|premise|subpremise|route&key=${key}`,
    { cache: "no-store" }
  );
  if (!res.ok) return "";
  const data = await res.json();
  return data.results?.[0]?.formatted_address ?? "";
}
