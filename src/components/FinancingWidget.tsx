"use client";

import { useState } from "react";
import { formatInr } from "@/lib/format";

const TENURES = [3, 5, 7, 10];
const DEFAULT_RATE = 7; // PM Surya Ghar collateral-free loan ~7%

function emi(principal: number, ratePct: number, years: number): number {
  const n = years * 12;
  const r = ratePct / 100 / 12;
  if (principal <= 0) return 0;
  return r === 0 ? principal / n : (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
}

export function FinancingWidget({
  netCostInr,
  monthlySavingsInr,
}: {
  netCostInr: number;
  monthlySavingsInr: number;
}) {
  const [years, setYears] = useState(7);
  const [rate, setRate] = useState(DEFAULT_RATE);
  const [down, setDown] = useState(0);

  const principal = Math.max(netCostInr - down, 0);
  const monthlyEmi = emi(principal, rate, years);
  const totalInterest = monthlyEmi * years * 12 - principal;
  const netMonthly = monthlyEmi - monthlySavingsInr;

  return (
    <div className="glass rounded-3xl p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted">Monthly EMI</p>
          <p className="text-3xl font-bold solar-text">{formatInr(monthlyEmi)}</p>
          <p className="mt-1 text-xs text-muted">
            on {formatInr(principal)} over {years} yrs @ {rate}%
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">EMI minus your savings</p>
          <p className={`text-2xl font-bold ${netMonthly <= 0 ? "text-aurora" : ""}`}>
            {netMonthly <= 0 ? "Cash-flow positive" : `${formatInr(netMonthly)}/mo`}
          </p>
          <p className="mt-1 text-xs text-muted">
            you save {formatInr(monthlySavingsInr)}/mo on power
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {TENURES.map((t) => (
          <button
            key={t}
            onClick={() => setYears(t)}
            className={`rounded-xl px-3 py-2 text-sm transition-colors ${
              years === t ? "solar-bg text-space font-semibold" : "glass hover:bg-white/10"
            }`}
          >
            {t} years
          </button>
        ))}
      </div>

      <div className="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
        <label className="glass rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <span className="text-muted whitespace-nowrap">Down payment ₹</span>
          <input
            value={down || ""}
            onChange={(e) => setDown(Number(e.target.value.replace(/[^0-9]/g, "")) || 0)}
            inputMode="numeric"
            placeholder="0"
            className="bg-transparent text-right outline-none w-28"
          />
        </label>
        <label className="glass rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <span className="text-muted whitespace-nowrap">Interest %</span>
          <input
            value={rate}
            onChange={(e) => setRate(Number(e.target.value.replace(/[^0-9.]/g, "")) || 0)}
            inputMode="decimal"
            className="bg-transparent text-right outline-none w-20"
          />
        </label>
      </div>

      <p className="mt-4 text-xs text-muted">
        Total interest over {years} years ≈ {formatInr(totalInterest)}. PM Surya Ghar
        offers collateral-free rooftop-solar loans around 7%. Indicative only.
      </p>
    </div>
  );
}
