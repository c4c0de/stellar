// India / Kerala financial + tariff model.
//
// These figures are APPROXIMATIONS sourced from public KSEB tariff orders and
// the PM Surya Ghar Muft Bijli Yojana (Feb 2024). Tariffs are revised by the
// Kerala State Electricity Regulatory Commission periodically — update the
// slabs below from the latest KSERC order. Nothing here is a live API because
// no free, reliable tariff API exists for Indian DISCOMs.

export interface TariffSlab {
  /** Upper bound of this slab in units (kWh). Use Infinity for the top slab. */
  upTo: number;
  ratePerUnit: number;
}

/**
 * KSEB LT-1A domestic tariff (monthly), approximate post-2023 revision.
 * Kerala uses a telescopic structure for consumption up to 250 units and a
 * non-telescopic (flat-by-bracket) structure above 250 units.
 */
export const KSEB_TELESCOPIC: TariffSlab[] = [
  { upTo: 50, ratePerUnit: 3.25 },
  { upTo: 100, ratePerUnit: 4.05 },
  { upTo: 150, ratePerUnit: 5.1 },
  { upTo: 200, ratePerUnit: 6.95 },
  { upTo: 250, ratePerUnit: 8.2 },
];

/** Non-telescopic: whole consumption billed at the bracket's rate. */
export const KSEB_NON_TELESCOPIC: { upTo: number; ratePerUnit: number }[] = [
  { upTo: 300, ratePerUnit: 6.4 },
  { upTo: 350, ratePerUnit: 7.25 },
  { upTo: 400, ratePerUnit: 7.6 },
  { upTo: 500, ratePerUnit: 7.9 },
  { upTo: Infinity, ratePerUnit: 8.8 },
];

/** Fixed monthly charge (₹) — varies by sanctioned load; approximate. */
export const KSEB_FIXED_CHARGE = 80;
/** Electricity duty + cess as a fraction of energy charge (approx). */
export const KSEB_DUTY_FRACTION = 0.1;

/** Compute an approximate KSEB monthly bill (₹) for a given consumption. */
export function ksebMonthlyBill(units: number): number {
  if (units <= 0) return KSEB_FIXED_CHARGE;
  let energy = 0;
  if (units <= 250) {
    let remaining = units;
    let prev = 0;
    for (const slab of KSEB_TELESCOPIC) {
      const portion = Math.max(0, Math.min(units, slab.upTo) - prev);
      energy += portion * slab.ratePerUnit;
      prev = slab.upTo;
      remaining -= portion;
      if (remaining <= 0) break;
    }
  } else {
    const bracket =
      KSEB_NON_TELESCOPIC.find((b) => units <= b.upTo) ??
      KSEB_NON_TELESCOPIC[KSEB_NON_TELESCOPIC.length - 1];
    energy = units * bracket.ratePerUnit;
  }
  return energy * (1 + KSEB_DUTY_FRACTION) + KSEB_FIXED_CHARGE;
}

/**
 * PM Surya Ghar Muft Bijli Yojana central subsidy (₹):
 *   ₹30,000/kW for the first 2 kW, +₹18,000 for the 3rd kW, capped at ₹78,000.
 */
export function pmSuryaGharSubsidy(systemSizeKw: number): number {
  const firstTwo = Math.min(systemSizeKw, 2) * 30000;
  const third = Math.min(Math.max(systemSizeKw - 2, 0), 1) * 18000;
  return Math.min(firstTwo + third, 78000);
}

/** Optional Kerala state top-up subsidy (₹). Default 0; override via env. */
export function keralaStateSubsidy(): number {
  const flat = Number(process.env.KERALA_STATE_SUBSIDY_INR ?? "0");
  return isFinite(flat) ? flat : 0;
}

/** Turnkey installed cost per kW (₹), tiered — smaller systems cost more/kW. */
export function installCostPerKwInr(systemSizeKw: number): number {
  const override = Number(process.env.INSTALL_COST_PER_KW_INR ?? "");
  if (isFinite(override) && override > 0) return override;
  if (systemSizeKw <= 3) return 65000;
  if (systemSizeKw <= 10) return 58000;
  return 52000;
}

// Financing & battery (PM Surya Ghar collateral-free loan ~7%; Li-ion storage).
export const PM_SURYA_GHAR_LOAN_RATE = 0.07; // annual interest
export const DEFAULT_LOAN_YEARS = 7;
export const BATTERY_COST_PER_KWH_INR = 50000; // installed Li-ion, approx
export const BATTERY_USABLE_FRACTION = 0.9; // depth of discharge
export const DEFAULT_ESSENTIAL_LOAD_KW = 0.5; // lights/fan/router during a cut

export const INDIA_GRID_CARBON_KG_PER_KWH = 0.71; // CEA grid emission factor (approx)
export const TARIFF_ESCALATION = 0.05; // assumed annual tariff rise
export const PANEL_DEGRADATION = 0.005; // annual output loss
export const SYSTEM_LIFETIME_YEARS = 25;
export const DEFAULT_MONTHLY_CONSUMPTION_KWH = 300; // typical Kerala household
export const TREE_CO2_KG_PER_YEAR = 21; // ~kg CO2 sequestered per tree/year

export const REGION_LABEL = "Kerala, India";
export const TARIFF_NAME = "KSEB LT-1A Domestic (approx.)";
