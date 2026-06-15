import { env } from "@/lib/env";

const STATIC_MAPS = "https://maps.googleapis.com/maps/api/staticmap";

export interface StaticMapSpec {
  lat: number;
  lng: number;
  zoom: number;
  sizePx: number;
}

/**
 * Build a Google Static Maps satellite image URL. The key is server-side; this
 * URL is fetched/proxied by our /api/satellite route so it never reaches the
 * browser with the raw key.
 */
export function staticSatelliteUrl(spec: StaticMapSpec): string {
  const key = env.googleMapsKey;
  if (!key) throw new Error("GOOGLE_MAPS_API_KEY is required for satellite imagery.");
  const params = new URLSearchParams({
    center: `${spec.lat},${spec.lng}`,
    zoom: String(spec.zoom),
    size: `${spec.sizePx}x${spec.sizePx}`,
    scale: "2",
    maptype: "satellite",
    format: "png",
    key,
  });
  return `${STATIC_MAPS}?${params}`;
}

// --- Web Mercator projection (matches Google Maps pixel space) ---
// Used to project panel lat/lng onto the static image so the overlay aligns.

const TILE_SIZE = 256;

function project(lat: number, lng: number): { x: number; y: number } {
  const siny = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: TILE_SIZE * (0.5 + lng / 360),
    y: TILE_SIZE * (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI)),
  };
}

/**
 * Convert a lat/lng to pixel coordinates within a static map image of the given
 * spec. (0,0) is the top-left of the rendered image (logical px, scale handled
 * by the client via the displayed size).
 */
export function latLngToPixel(
  lat: number,
  lng: number,
  spec: StaticMapSpec
): { x: number; y: number } {
  const scale = Math.pow(2, spec.zoom);
  const world = project(lat, lng);
  const center = project(spec.lat, spec.lng);
  return {
    x: (world.x - center.x) * scale + spec.sizePx / 2,
    y: (world.y - center.y) * scale + spec.sizePx / 2,
  };
}
