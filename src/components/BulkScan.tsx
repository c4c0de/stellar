"use client";

import { useState } from "react";
import type { ScanRow } from "@/app/api/admin/scan/route";

const inr = (n?: number) =>
  typeof n === "number" ? `₹${Math.round(n).toLocaleString("en-IN")}` : "—";

function ratingColor(r?: string) {
  if (r === "Excellent") return "bg-emerald-400/20 text-emerald-300";
  if (r === "Good") return "bg-aurora/20 text-aurora";
  if (r === "Fair") return "bg-yellow-400/20 text-yellow-300";
  return "bg-white/10 text-muted";
}

export function BulkScan() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<ScanRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function scan() {
    const addresses = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length >= 3)
      .slice(0, 25);
    if (!addresses.length) return;
    setLoading(true);
    setError(null);
    setRows(null);
    try {
      const res = await fetch("/api/admin/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addresses }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scan failed.");
      setRows(data.rows as ScanRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="glass rounded-2xl p-5">
        <h2 className="font-semibold">Prospect scan</h2>
        <p className="mt-1 text-sm text-muted">
          Paste up to 25 addresses (one per line). Hermes-grade Solar Scores rank
          which rooftops are worth approaching.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder={"Kakkanad, Kochi 682030\nPanampilly Nagar, Kochi\nVytilla, Kochi"}
          className="mt-3 w-full glass rounded-xl px-4 py-3 outline-none text-sm font-mono placeholder:text-muted/60"
        />
        <button
          onClick={scan}
          disabled={loading}
          className="mt-3 solar-bg text-space font-semibold rounded-xl px-6 py-3 disabled:opacity-60"
        >
          {loading ? "Scanning rooftops…" : "Scan & score"}
        </button>
        {error && <p className="mt-3 text-sm text-solar-3">{error}</p>}
      </div>

      {rows && (
        <div className="glass rounded-2xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted text-xs">
              <tr className="border-b border-white/10 text-left">
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3">System</th>
                <th className="px-4 py-3">Save/mo</th>
                <th className="px-4 py-3">Payback</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-white/5">
                  <td className="px-4 py-3">
                    {r.error ? (
                      "—"
                    ) : (
                      <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${ratingColor(r.rating)}`}>
                        {r.score} · {r.rating}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate">
                    {r.formattedAddress ?? r.input}
                    {r.error && <span className="block text-xs text-solar-3">{r.error}</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.systemSizeKw ? `${r.systemSizeKw} kW` : "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{inr(r.monthlySavingsInr)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.paybackYears ? `${r.paybackYears} yrs` : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{r.dataSource ?? "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.reportId && (
                      <a
                        href={`/report/${r.reportId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="solar-text hover:underline"
                      >
                        Open
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
