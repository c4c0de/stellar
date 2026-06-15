"use client";

import { useState } from "react";
import type { LeadRecord } from "@/lib/store";
import { HermesChat } from "./HermesChat";
import { AdminNav } from "./AdminNav";

const inr = (n?: number) =>
  typeof n === "number" ? `₹${Math.round(n).toLocaleString("en-IN")}` : "—";

const OWNER_SUGGESTIONS = [
  "Draft a friendly WhatsApp message to this homeowner",
  "Summarise the pitch in 3 bullets",
  "What objections might they have, and how do I handle them?",
  "മലയാളത്തിൽ ഒരു സന്ദേശം എഴുതാമോ?",
];

function reportIdOf(lead: LeadRecord): string | null {
  if (lead.reportId) return lead.reportId;
  if (lead.reportUrl) {
    const m = lead.reportUrl.match(/\/report\/([a-zA-Z0-9-]+)/);
    if (m) return m[1];
  }
  return null;
}

export function AdminDashboard({ leads }: { leads: LeadRecord[] }) {
  const [selected, setSelected] = useState<LeadRecord | null>(leads[0] ?? null);

  const withPhone = leads.filter((l) => l.phone).length;
  const pipeline = leads.reduce((s, l) => s + (l.netCostInr ?? 0), 0);

  const selectedReportId = selected ? reportIdOf(selected) : null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <AdminNav active="enquiries" />

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Enquiries" value={String(leads.length)} />
        <Stat label="With phone" value={String(withPhone)} />
        <Stat label="Pipeline value" value={inr(pipeline)} />
        <Stat
          label="Avg system"
          value={
            leads.length
              ? `${(
                  leads.reduce((s, l) => s + (l.systemSizeKw ?? 0), 0) / leads.length
                ).toFixed(1)} kW`
              : "—"
          }
        />
      </div>

      <div className="mt-6 grid lg:grid-cols-5 gap-5">
        {/* Lead list */}
        <div className="lg:col-span-3 glass rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 text-sm text-muted">
            Enquiries (newest first)
          </div>
          {leads.length === 0 ? (
            <p className="p-6 text-muted">No enquiries captured yet.</p>
          ) : (
            <div className="max-h-[32rem] overflow-y-auto">
              {leads.map((l, i) => {
                const active = selected === l;
                return (
                  <button
                    key={l.id ?? i}
                    onClick={() => setSelected(l)}
                    className={`w-full text-left px-4 py-3 border-b border-white/5 transition-colors ${
                      active ? "bg-white/10" : "hover:bg-white/5"
                    }`}
                  >
                    <div className="flex justify-between gap-3">
                      <span className="font-medium truncate">{l.email}</span>
                      <span className="text-xs text-muted whitespace-nowrap">
                        {new Date(l.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <div className="text-xs text-muted truncate">
                      {l.address ?? "—"}
                      {l.phone ? ` · ${l.phone}` : ""}
                      {l.systemSizeKw ? ` · ${l.systemSizeKw} kW` : ""}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail + Hermes */}
        <div className="lg:col-span-2 space-y-4">
          {selected ? (
            <>
              <div className="glass rounded-2xl p-5">
                <h3 className="font-semibold">{selected.email}</h3>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <Row label="Phone" value={selected.phone ?? "—"} />
                  <Row label="Address" value={selected.address ?? "—"} />
                  <Row
                    label="System"
                    value={selected.systemSizeKw ? `${selected.systemSizeKw} kW` : "—"}
                  />
                  <Row label="Save / month" value={inr(selected.monthlySavingsInr)} />
                  <Row label="Net cost" value={inr(selected.netCostInr)} />
                  <Row
                    label="Payback"
                    value={selected.paybackYears ? `${selected.paybackYears} yrs` : "—"}
                  />
                  {selected.referrer && (
                    <Row label="Referred by" value={`report ${selected.referrer.slice(0, 8)}…`} />
                  )}
                </dl>
                {selectedReportId && (
                  <a
                    href={`/report/${selectedReportId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-block text-sm solar-text hover:underline"
                  >
                    Open their report →
                  </a>
                )}
              </div>

              {selectedReportId ? (
                <HermesChat
                  key={selectedReportId}
                  reportId={selectedReportId}
                  mode="owner"
                  suggestions={OWNER_SUGGESTIONS}
                  placeholder="Ask Hermes / draft a message…"
                />
              ) : (
                <div className="glass rounded-2xl p-5 text-sm text-muted">
                  No linked report for this enquiry, so Hermes can&apos;t load its context.
                </div>
              )}
            </>
          ) : (
            <div className="glass rounded-2xl p-6 text-muted">Select an enquiry.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="text-xl font-bold solar-text">{value}</div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
