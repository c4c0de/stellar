import { NextResponse } from "next/server";
import { z } from "zod";
import { generateBeautyRender } from "@/lib/providers/gemini";
import { staticSatelliteUrl } from "@/lib/providers/mapsStatic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  lat: z.number(),
  lng: z.number(),
  zoom: z.number().default(20),
  size: z.number().default(640),
  panelCount: z.number().min(1).max(2000),
  systemSizeKw: z.number().min(0.1).max(1000),
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const baseImageUrl = staticSatelliteUrl({
      lat: parsed.lat,
      lng: parsed.lng,
      zoom: parsed.zoom,
      sizePx: parsed.size,
    });
    const dataUrl = await generateBeautyRender({
      baseImageUrl,
      panelCount: parsed.panelCount,
      systemSizeKw: parsed.systemSizeKw,
    });
    return NextResponse.json({ dataUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Render failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
