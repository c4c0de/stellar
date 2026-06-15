"use client";

import { useState } from "react";
import type { SolarReport } from "@/lib/types";

export function LeadCapture({ report }: { report: SolarReport }) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [emailed, setEmailed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setError(null);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone: phone || undefined,
          address: report.geocode.formattedAddress,
          systemSizeKw: report.roof.systemSizeKw,
          annualKwh: report.roof.annualProductionKwh,
          monthlySavingsInr: report.savings.monthlySavingsInr,
          netCostInr: report.cost.netCostInr,
          paybackYears: report.cost.paybackYears,
          reportId: report.id,
          referrer:
            typeof window !== "undefined"
              ? localStorage.getItem("stellar_ref") ?? undefined
              : undefined,
          reportUrl:
            typeof window !== "undefined"
              ? `${window.location.origin}/report/${report.id}`
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save.");
      setEmailed(Boolean(data.emailed));
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="glass glow rounded-3xl p-8 text-center no-print">
        <h3 className="text-xl font-semibold">You&apos;re all set ☀️</h3>
        <p className="mt-2 text-muted">
          {emailed
            ? `We've emailed your report to ${email} and will connect you with a verified installer near ${report.assumptions.region}.`
            : `Saved! We'll send your report to ${email} and connect you with a verified installer near ${report.assumptions.region}.`}
        </p>
      </div>
    );
  }

  return (
    <div className="glass glow rounded-3xl p-8 no-print">
      <h3 className="text-xl font-semibold">Get the full report + installer quotes</h3>
      <p className="mt-2 text-sm text-muted">
        We&apos;ll send your detailed PDF and connect you with vetted Kerala installers.
        No spam.
      </p>
      <form onSubmit={submit} className="mt-5 flex flex-col sm:flex-row gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          className="flex-1 glass rounded-xl px-4 py-3 outline-none placeholder:text-muted/70"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone (optional)"
          className="sm:w-44 glass rounded-xl px-4 py-3 outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          disabled={status === "saving"}
          className="solar-bg text-space font-semibold rounded-xl px-6 py-3 disabled:opacity-60 transition-transform hover:scale-[1.02] active:scale-95"
        >
          {status === "saving" ? "Sending…" : "Send my report"}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-solar-3">{error}</p>}
    </div>
  );
}
