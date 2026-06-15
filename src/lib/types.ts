// Core domain types for Stellar solar reports.

export interface GeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
  /** Which provider resolved the address. */
  source: "google" | "nominatim";
}

/** A single panel projected to pixel space over a static satellite image. */
export interface PanelPixel {
  /** Polygon corners in image pixels (clockwise), length 4. */
  points: { x: number; y: number }[];
  /** Relative yearly DC output of this panel, 0..1, for heat shading. */
  intensity: number;
}

/** Geometry needed to render the accurate panel overlay on the client. */
export interface PanelOverlay {
  imageWidth: number;
  imageHeight: number;
  panels: PanelPixel[];
  panelCount: number;
}

export type DataSource = "google-solar" | "estimate";

export interface RoofInsights {
  /** Usable system size we recommend, in kW DC. */
  systemSizeKw: number;
  /** Number of panels in the recommended configuration. */
  panelCount: number;
  /** Watts per panel used in the model. */
  panelWattage: number;
  /** Estimated AC energy the system produces per year, in kWh. */
  annualProductionKwh: number;
  /** Usable roof area in square metres (when available). */
  roofAreaSqm: number | null;
  /** Max sunshine hours/year for the roof (when available). */
  maxSunshineHours: number | null;
  /** Roof tilt + azimuth of the best segment (when available). */
  tiltDegrees: number | null;
  azimuthDegrees: number | null;
  /** Where the numbers came from. */
  dataSource: DataSource;
  /** Carbon offset factor used (kg CO2 per kWh), region-specific. */
  carbonOffsetFactorKgPerKwh: number;
}

export interface SavingsBreakdown {
  monthlyConsumptionKwh: number;
  monthlySolarKwh: number;
  /** Units exported to grid each month (net metering), kWh. */
  monthlyExportKwh: number;
  billBeforeInr: number;
  billAfterInr: number;
  monthlySavingsInr: number;
  annualSavingsInr: number;
  /** 25-year cumulative savings accounting for tariff escalation + degradation. */
  lifetimeSavingsInr: number;
  annualCo2OffsetKg: number;
  /** Equivalent trees planted per year. */
  treesEquivalent: number;
}

export interface CostBreakdown {
  systemSizeKw: number;
  costPerKwInr: number;
  grossCostInr: number;
  centralSubsidyInr: number;
  stateSubsidyInr: number;
  netCostInr: number;
  /** Simple payback period in years. */
  paybackYears: number;
  /** 25-year return on investment, multiple of net cost. */
  roiMultiple: number;
}

export interface RenderImages {
  /** Static satellite/aerial base image URL (server proxies the key). */
  satelliteUrl: string;
  /** Center + zoom used so the client can project the overlay. */
  mapCenter: { lat: number; lng: number };
  mapZoom: number;
  mapSizePx: number;
}

export interface SolarReport {
  id: string;
  geocode: GeocodeResult;
  roof: RoofInsights;
  savings: SavingsBreakdown;
  cost: CostBreakdown;
  render: RenderImages;
  overlay: PanelOverlay | null;
  /** Assumptions surfaced to the user for transparency. */
  assumptions: {
    region: string;
    tariffName: string;
    consumptionSource: "user" | "default";
    notes: string[];
  };
  generatedAt: string;
}
