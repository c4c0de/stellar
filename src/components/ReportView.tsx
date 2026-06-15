"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { SolarReport } from "@/lib/types";
import { formatInr, formatKw, formatKwh, formatNumber } from "@/lib/format";
import { RoofRender } from "./RoofRender";
import { LeadCapture } from "./LeadCapture";
import { SearchForm } from "./SearchForm";
import { ShareBar } from "./ShareBar";
import { FinancingWidget } from "./FinancingWidget";
import { LanguageToggle, useT } from "./i18n";

const LOADING_STEPS = [
  "Locating your roof…",
  "Reading satellite + solar data…",
  "Designing your panel layout…",
  "Crunching savings & subsidy…",
];

export function ReportView({ initialReport }: { initialReport?: SolarReport } = {}) {
  const params = useSearchParams();
  const address = params.get("address") ?? "";
  const latParam = params.get("lat");
  const lngParam = params.get("lng");
  const bill = params.get("bill");
  const unitsParam = params.get("units");
  const hasCoords = latParam !== null && lngParam !== null;
  const { t } = useT();

  const [report, setReport] = useState<SolarReport | null>(initialReport ?? null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (initialReport || (!address && !hasCoords)) return;
    const ticker = setInterval(
      () => setStep((s) => (s + 1) % LOADING_STEPS.length),
      1400
    );

    const monthlyConsumptionKwh = unitsParam ? Number(unitsParam) : undefined;
    const monthlyBillInr = bill ? Number(bill) : undefined;
    const body = hasCoords
      ? {
          lat: Number(latParam),
          lng: Number(lngParam),
          formattedAddress: address || undefined,
          monthlyBillInr,
          monthlyConsumptionKwh,
        }
      : { address, monthlyBillInr, monthlyConsumptionKwh };

    fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not generate report.");
        setReport(data as SolarReport);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Something went wrong."))
      .finally(() => clearInterval(ticker));

    return () => clearInterval(ticker);
  }, [initialReport, address, bill, unitsParam, hasCoords, latParam, lngParam]);

  if (error) return <ErrorState message={error} />;
  if (!report) {
    if (!address && !hasCoords) return <ErrorState message="No location provided." />;
    return <LoadingState step={step} address={address || "your location"} />;
  }

  const { roof, savings, cost, assumptions } = report;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 animate-in">
      <TopBar address={report.geocode.formattedAddress} reportId={report.id} />

      <div className="mt-6 grid lg:grid-cols-2 gap-6">
        <RoofRender
          render={report.render}
          overlay={report.overlay}
          panelCount={roof.panelCount}
          systemSizeKw={roof.systemSizeKw}
        />

        <div className="grid grid-cols-2 gap-4 content-start">
          <Hero
            label={t("report.system")}
            value={formatKw(roof.systemSizeKw)}
            sub={`${roof.panelCount} panels · ${roof.panelWattage}W each`}
          />
          <Hero
            label={t("report.generates")}
            value={formatKwh(roof.annualProductionKwh)}
            sub={`≈ ${formatKwh(roof.annualProductionKwh / 12)} per month`}
          />
          <Hero
            label={t("report.save_month")}
            value={formatInr(savings.monthlySavingsInr)}
            sub={`${formatInr(savings.annualSavingsInr)} per year`}
            highlight
          />
          <Hero
            label={t("report.payback")}
            value={isFinite(cost.paybackYears) ? `${formatNumber(cost.paybackYears)} yrs` : "—"}
            sub={`${formatNumber(cost.roiMultiple)}× return over 25 yrs`}
          />
        </div>
      </div>

      {/* Bill impact */}
      <Section title={t("report.bill_title")}>
        <div className="grid sm:grid-cols-3 gap-4">
          <BillCard label="Now" value={formatInr(savings.billBeforeInr)} tone="muted" />
          <BillCard label="With solar" value={formatInr(savings.billAfterInr)} tone="solar" />
          <BillCard
            label="Monthly saving"
            value={formatInr(savings.monthlySavingsInr)}
            tone="aurora"
          />
        </div>
        <p className="mt-4 text-sm text-muted">
          Based on {formatKwh(savings.monthlyConsumptionKwh)}/month usage
          {assumptions.consumptionSource === "default" && " (typical Kerala home — add your bill for accuracy)"}.
          Solar covers {formatKwh(savings.monthlySolarKwh)}/month
          {savings.monthlyExportKwh > 0 && `, exporting ${formatKwh(savings.monthlyExportKwh)} to the grid`}.
        </p>
      </Section>

      {/* Cost */}
      <Section title={t("report.cost_title")}>
        <div className="glass rounded-3xl p-6">
          <Row label="System cost" value={formatInr(cost.grossCostInr)} />
          <Row
            label="PM Surya Ghar subsidy"
            value={`– ${formatInr(cost.centralSubsidyInr)}`}
            accent
          />
          {cost.stateSubsidyInr > 0 && (
            <Row label="Kerala state subsidy" value={`– ${formatInr(cost.stateSubsidyInr)}`} accent />
          )}
          <div className="border-t border-white/10 my-3" />
          <Row label="Your net cost" value={formatInr(cost.netCostInr)} bold big />
          <p className="mt-3 text-sm text-muted">
            At {formatInr(cost.costPerKwInr)}/kW installed. Recovered in about{" "}
            {isFinite(cost.paybackYears) ? `${formatNumber(cost.paybackYears)} years` : "—"} —
            then it&apos;s {formatInr(savings.lifetimeSavingsInr, { compact: true })} of lifetime savings.
          </p>
        </div>
      </Section>

      {/* Financing */}
      <Section title={t("report.finance_title")}>
        <FinancingWidget
          netCostInr={cost.netCostInr}
          monthlySavingsInr={savings.monthlySavingsInr}
        />
      </Section>

      {/* Impact */}
      <Section title={t("report.impact_title")}>
        <div className="grid sm:grid-cols-2 gap-4">
          <BillCard
            label="CO₂ avoided / year"
            value={`${formatNumber(savings.annualCo2OffsetKg / 1000, 2)} tonnes`}
            tone="aurora"
          />
          <BillCard
            label="Equivalent to planting"
            value={`${savings.treesEquivalent} trees/yr`}
            tone="solar"
          />
        </div>
      </Section>

      <div className="mt-10">
        <LeadCapture report={report} />
      </div>

      {assumptions.notes.length > 0 && (
        <div className="mt-8 glass rounded-2xl p-5 text-sm text-muted">
          <strong className="text-ink">Good to know</strong>
          <ul className="mt-2 list-disc list-inside space-y-1">
            {assumptions.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs">
            Tariff model: {assumptions.tariffName}. Figures are estimates for {assumptions.region};
            confirm with a certified installer and your latest KSEB tariff.
          </p>
        </div>
      )}
    </div>
  );
}

function TopBar({ address, reportId }: { address: string; reportId?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <Link href="/" className="text-lg font-bold solar-text">Stellar</Link>
      <div className="flex items-center gap-4">
        <LanguageToggle />
        <div className="text-right hidden sm:block">
          <p className="text-xs text-muted">Report for</p>
          <p className="text-sm font-medium max-w-xs truncate">{address}</p>
        </div>
        <ShareBar address={address} reportId={reportId} />
      </div>
    </div>
  );
}

function Hero({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div className={`glass rounded-2xl p-5 ${highlight ? "glow" : ""}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${highlight ? "solar-text" : ""}`}>{value}</p>
      <p className="mt-1 text-xs text-muted">{sub}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold mb-4">{title}</h2>
      {children}
    </section>
  );
}

function BillCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "muted" | "solar" | "aurora";
}) {
  const color =
    tone === "solar" ? "solar-text" : tone === "aurora" ? "text-aurora" : "text-ink";
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function Row({
  label,
  value,
  accent,
  bold,
  big,
}: {
  label: string;
  value: string;
  accent?: boolean;
  bold?: boolean;
  big?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className={`text-muted ${bold ? "text-ink font-medium" : ""}`}>{label}</span>
      <span
        className={`${big ? "text-2xl" : ""} ${bold ? "font-bold" : ""} ${
          accent ? "text-aurora" : "text-ink"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function LoadingState({ step, address }: { step: number; address: string }) {
  return (
    <div className="mx-auto max-w-md px-6 py-32 text-center">
      <div className="mx-auto w-12 h-12 rounded-full border-2 border-white/15 border-t-[var(--color-solar-2)] animate-spin-slow" />
      <p className="mt-6 text-lg font-medium animate-pulse-soft">{LOADING_STEPS[step]}</p>
      <p className="mt-2 text-sm text-muted truncate">{address}</p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">We hit a snag</h1>
      <p className="mt-3 text-muted">{message}</p>
      <div className="mt-8">
        <SearchForm compact />
      </div>
      <Link href="/" className="mt-6 inline-block text-sm solar-text hover:underline">
        ← Back home
      </Link>
    </div>
  );
}
