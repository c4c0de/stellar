import {
  BATTERY_COST_PER_KWH_INR,
  BATTERY_USABLE_FRACTION,
  DEFAULT_ESSENTIAL_LOAD_KW,
  DEFAULT_LOAN_YEARS,
  PM_SURYA_GHAR_LOAN_RATE,
} from "@/lib/config/india";
import type { RoofInsights, SolarReport } from "@/lib/types";
import { computeCost } from "./cost";
import { computeSavings } from "./savings";

export interface EmiResult {
  principalInr: number;
  annualRatePct: number;
  years: number;
  emiInr: number;
  totalPaymentInr: number;
  totalInterestInr: number;
}

/** Standard reducing-balance EMI. Defaults to the PM Surya Ghar loan terms. */
export function loanEmi(
  principalInr: number,
  annualRatePct = PM_SURYA_GHAR_LOAN_RATE * 100,
  years = DEFAULT_LOAN_YEARS
): EmiResult {
  const n = Math.max(1, Math.round(years * 12));
  const r = annualRatePct / 100 / 12;
  const emi =
    r === 0 ? principalInr / n : (principalInr * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  const totalPayment = emi * n;
  return {
    principalInr: Math.round(principalInr),
    annualRatePct,
    years,
    emiInr: Math.round(emi),
    totalPaymentInr: Math.round(totalPayment),
    totalInterestInr: Math.round(totalPayment - principalInr),
  };
}

export interface BatteryResult {
  capacityKwh: number;
  costInr: number;
  usableKwh: number;
  backupHours: number;
  essentialLoadKw: number;
}

/** Rough cost + backup duration for adding Li-ion storage. */
export function batteryEstimate(
  capacityKwh: number,
  essentialLoadKw = DEFAULT_ESSENTIAL_LOAD_KW
): BatteryResult {
  const usable = capacityKwh * BATTERY_USABLE_FRACTION;
  return {
    capacityKwh,
    costInr: Math.round(capacityKwh * BATTERY_COST_PER_KWH_INR),
    usableKwh: Math.round(usable * 10) / 10,
    backupHours: Math.round((usable / essentialLoadKw) * 10) / 10,
    essentialLoadKw,
  };
}

export interface ResizeResult {
  systemSizeKw: number;
  panelCount: number;
  annualProductionKwh: number;
  monthlySavingsInr: number;
  annualSavingsInr: number;
  netCostInr: number;
  paybackYears: number;
}

/**
 * Recompute savings + cost for a different system size, holding the location's
 * production-per-kW and the household's consumption constant.
 */
export function recomputeForSize(report: SolarReport, newSizeKw: number): ResizeResult {
  const perKw =
    report.roof.systemSizeKw > 0
      ? report.roof.annualProductionKwh / report.roof.systemSizeKw
      : 1400;
  const annualProductionKwh = Math.round(perKw * newSizeKw);
  const panelCount = Math.max(1, Math.round((newSizeKw * 1000) / report.roof.panelWattage));

  const roof: RoofInsights = {
    ...report.roof,
    systemSizeKw: newSizeKw,
    panelCount,
    annualProductionKwh,
  };
  const savings = computeSavings(roof, report.savings.monthlyConsumptionKwh);
  const cost = computeCost(newSizeKw, savings);

  return {
    systemSizeKw: newSizeKw,
    panelCount,
    annualProductionKwh,
    monthlySavingsInr: savings.monthlySavingsInr,
    annualSavingsInr: savings.annualSavingsInr,
    netCostInr: cost.netCostInr,
    paybackYears: cost.paybackYears,
  };
}
