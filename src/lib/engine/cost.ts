import {
  installCostPerKwInr,
  keralaStateSubsidy,
  pmSuryaGharSubsidy,
} from "@/lib/config/india";
import type { CostBreakdown, SavingsBreakdown } from "@/lib/types";

/** Installed cost, subsidies, net outlay and payback for the system. */
export function computeCost(
  systemSizeKw: number,
  savings: SavingsBreakdown
): CostBreakdown {
  const costPerKw = installCostPerKwInr(systemSizeKw);
  const grossCost = systemSizeKw * costPerKw;
  const central = pmSuryaGharSubsidy(systemSizeKw);
  const state = keralaStateSubsidy();
  const netCost = Math.max(grossCost - central - state, 0);

  const paybackYears =
    savings.annualSavingsInr > 0 ? netCost / savings.annualSavingsInr : Infinity;
  const roiMultiple =
    netCost > 0 ? savings.lifetimeSavingsInr / netCost : 0;

  return {
    systemSizeKw,
    costPerKwInr: costPerKw,
    grossCostInr: Math.round(grossCost),
    centralSubsidyInr: Math.round(central),
    stateSubsidyInr: Math.round(state),
    netCostInr: Math.round(netCost),
    paybackYears: Math.round(paybackYears * 10) / 10,
    roiMultiple: Math.round(roiMultiple * 10) / 10,
  };
}
