import { NextResponse } from "next/server";
import { autocomplete } from "@/lib/providers/places";
import { MissingKeyError } from "@/lib/env";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 3) return NextResponse.json({ suggestions: [] });
  try {
    const suggestions = await autocomplete(q);
    return NextResponse.json({ suggestions });
  } catch (err) {
    if (err instanceof MissingKeyError) {
      return NextResponse.json({ suggestions: [], error: "not_configured" });
    }
    return NextResponse.json({ suggestions: [] }, { status: 502 });
  }
}
