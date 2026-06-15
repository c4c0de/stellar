import {
  ksebMonthlyBill,
  PANEL_DEGRADATION,
  SYSTEM_LIFETIME_YEARS,
  TARIFF_ESCALATION,
  TREE_CO2_KG_PER_YEAR,
} from "@/lib/config/india";
import type { RoofInsights, SavingsBreakdown } from "@/lib/types";

/**
 * Compute bill savings under a net-metering assumption: solar offsets on-site
 * consumption first; surplus is exported. Lifetime savings escalate the tariff
 * and degrade panel output year over year.
 */
export function computeSavings(
  roof: RoofInsights,
  monthlyConsumptionKwh: number
): SavingsBreakdown {
  const monthlySolarKwh = roof.annualProductionKwh / 12;
  const offset = Math.min(monthlyConsumptionKwh, monthlySolarKwh);
  const exportKwh = Math.max(monthlySolarKwh - monthlyConsumptionKwh, 0);

  const billBefore = ksebMonthlyBill(monthlyConsumptionKwh);
  const billAfter = ksebMonthlyBill(Math.max(monthlyConsumptionKwh - offset, 0));
  const monthlySavings = Math.max(billBefore - billAfter, 0);
  const annualSavings = monthlySavings * 12;

  let lifetime = 0;
  for (let y = 0; y < SYSTEM_LIFETIME_YEARS; y++) {
    lifetime +=
      annualSavings *
      Math.pow(1 + TARIFF_ESCALATION, y) *
      Math.pow(1 - PANEL_DEGRADATION, y);
  }

  const annualCo2 = roof.annualProductionKwh * roof.carbonOffsetFactorKgPerKwh;

  return {
    monthlyConsumptionKwh: Math.round(monthlyConsumptionKwh),
    monthlySolarKwh: Math.round(monthlySolarKwh),
    monthlyExportKwh: Math.round(exportKwh),
    billBeforeInr: Math.round(billBefore),
    billAfterInr: Math.round(billAfter),
    monthlySavingsInr: Math.round(monthlySavings),
    annualSavingsInr: Math.round(annualSavings),
    lifetimeSavingsInr: Math.round(lifetime),
    annualCo2OffsetKg: Math.round(annualCo2),
    treesEquivalent: Math.round(annualCo2 / TREE_CO2_KG_PER_YEAR),
  };
}
