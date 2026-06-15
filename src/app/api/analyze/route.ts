import { NextResponse } from "next/server";
import { z } from "zod";
import { geocode } from "@/lib/providers/geocode";
import { buildReport } from "@/lib/engine/report";
import { MissingKeyError } from "@/lib/env";
import { saveReport } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z
  .object({
    address: z.string().min(3).max(300).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    formattedAddress: z.string().max(300).optional(),
    monthlyBillInr: z.number().min(0).max(1_000_000).optional(),
    monthlyConsumptionKwh: z.number().min(0).max(100_000).optional(),
  })
  .refine((b) => b.address || (b.lat !== undefined && b.lng !== undefined), {
    message: "Provide an address or lat/lng.",
  });

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = Body.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : "Invalid request.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  try {
    const location = parsed.address
      ? await geocode(parsed.address)
      : {
          lat: parsed.lat!,
          lng: parsed.lng!,
          formattedAddress: parsed.formattedAddress ?? "Selected location",
          source: "google" as const,
        };

    const report = await buildReport({
      geocode: location,
      monthlyBillInr: parsed.monthlyBillInr,
      monthlyConsumptionKwh: parsed.monthlyConsumptionKwh,
    });
    // Persist so the report has a stable URL (sharing, OG, Hermes context).
    await saveReport(report).catch(() => {});
    return NextResponse.json(report);
  } catch (err) {
    if (err instanceof MissingKeyError) {
      return NextResponse.json(
        { error: `Server is missing configuration (${err.key}). See README setup.` },
        { status: 503 }
      );
    }
    const message = err instanceof Error ? err.message : "Something went wrong.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
