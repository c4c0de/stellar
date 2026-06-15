import { NextResponse } from "next/server";
import { reverseGeocode } from "@/lib/providers/places";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  if (!isFinite(lat) || !isFinite(lng)) {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }
  try {
    return NextResponse.json({ formattedAddress: await reverseGeocode(lat, lng) });
  } catch {
    return NextResponse.json({ formattedAddress: "" });
  }
}
