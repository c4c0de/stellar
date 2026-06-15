import { Suspense } from "react";
import { ReportView } from "@/components/ReportView";

export const dynamic = "force-dynamic";

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ address?: string; lat?: string; lng?: string; bill?: string }>;
}) {
  const sp = await searchParams;
  // Remount the view when the query changes so it re-fetches from a clean slate.
  const key = `${sp.lat ?? ""},${sp.lng ?? ""}::${sp.address ?? ""}::${sp.bill ?? ""}`;
  return (
    <main className="flex-1">
      <Suspense
        fallback={
          <div className="mx-auto max-w-md px-6 py-32 text-center text-muted">
            Loading…
          </div>
        }
      >
        <ReportView key={key} />
      </Suspense>
    </main>
  );
}
