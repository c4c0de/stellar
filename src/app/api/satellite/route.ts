import { NextResponse } from "next/server";
import { staticSatelliteUrl } from "@/lib/providers/mapsStatic";

export const runtime = "nodejs";

/** Proxy Google Static Maps so the API key never reaches the browser. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const zoom = Number(searchParams.get("zoom") ?? "20");
  const size = Number(searchParams.get("size") ?? "640");

  if (!isFinite(lat) || !isFinite(lng)) {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }

  try {
    const url = staticSatelliteUrl({ lat, lng, zoom, sizePx: size });
    const upstream = await fetch(url, { cache: "no-store" });
    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Imagery unavailable (${upstream.status}).` },
        { status: 502 }
      );
    }
    const body = await upstream.arrayBuffer();
    return new NextResponse(body, {
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "image/png",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Imagery error.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
