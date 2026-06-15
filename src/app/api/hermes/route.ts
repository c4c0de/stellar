import { NextResponse } from "next/server";
import { z } from "zod";
import { askHermes } from "@/lib/providers/hermes";
import { getReport } from "@/lib/store";
import { isAdmin } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  reportId: z.string().min(1),
  mode: z.enum(["advisor", "owner"]).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        text: z.string().min(1).max(2000),
      })
    )
    .min(1)
    .max(40),
});

export async function POST(req: Request) {
  // Hermes is an internal tool — owner/admin only. Never exposed to the public.
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  let parsed;
  try {
    parsed = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const report = await getReport(parsed.reportId);
  if (!report) {
    return NextResponse.json(
      { error: "I lost the report context — please reload the page." },
      { status: 404 }
    );
  }

  try {
    const reply = await askHermes(report, parsed.messages, parsed.mode ?? "advisor");
    return NextResponse.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Hermes failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
