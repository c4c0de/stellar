import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdmin } from "@/lib/admin";
import { geocode } from "@/lib/providers/geocode";
import { buildReport } from "@/lib/engine/report";
import { solarScore } from "@/lib/engine/score";
import { saveReport } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const Body = z.object({
  addresses: z.array(z.string().min(3).max(300)).min(1).max(25),
});

export interface ScanRow {
  input: string;
  formattedAddress?: string;
  reportId?: string;
  systemSizeKw?: number;
  annualKwh?: number;
  monthlySavingsInr?: number;
  netCostInr?: number;
  paybackYears?: number;
  dataSource?: string;
  score?: number;
  rating?: string;
  error?: string;
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  let parsed;
  try {
    parsed = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Provide 1–25 addresses." }, { status: 400 });
  }

  const rows: ScanRow[] = [];
  for (const input of parsed.addresses) {
    try {
      const loc = await geocode(input);
      const report = await buildReport({ geocode: loc });
      await saveReport(report).catch(() => {});
      const { score, rating } = solarScore(report);
      rows.push({
        input,
        formattedAddress: report.geocode.formattedAddress,
        reportId: report.id,
        systemSizeKw: report.roof.systemSizeKw,
        annualKwh: report.roof.annualProductionKwh,
        monthlySavingsInr: report.savings.monthlySavingsInr,
        netCostInr: report.cost.netCostInr,
        paybackYears: report.cost.paybackYears,
        dataSource: report.roof.dataSource,
        score,
        rating,
      });
    } catch (err) {
      rows.push({ input, error: err instanceof Error ? err.message : "failed" });
    }
  }

  rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return NextResponse.json({ rows });
}
