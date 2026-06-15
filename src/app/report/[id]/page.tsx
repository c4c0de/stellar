import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ReportView } from "@/components/ReportView";
import { getReport } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) return { title: "Report not found · Stellar" };
  const place = report.geocode.formattedAddress;
  const saving = `₹${Math.round(report.savings.monthlySavingsInr).toLocaleString("en-IN")}/mo`;
  return {
    title: `Solar report · ${place} · Stellar`,
    description: `${report.roof.systemSizeKw} kW system · save ${saving} · payback ${report.cost.paybackYears} yrs.`,
    openGraph: {
      title: `${report.roof.systemSizeKw} kW solar · save ${saving}`,
      description: place,
      type: "article",
    },
  };
}

export default async function SavedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getReport(id);

  if (!report) {
    return (
      <main className="flex-1 grid place-items-center px-6 py-32 text-center">
        <div>
          <h1 className="text-2xl font-semibold">Report not found</h1>
          <p className="mt-3 text-muted">
            It may have expired. Generate a fresh one from the home page.
          </p>
          <Link href="/" className="mt-6 inline-block solar-text hover:underline">
            ← Back home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1">
      <Suspense fallback={null}>
        <ReportView initialReport={report} />
      </Suspense>
    </main>
  );
}
