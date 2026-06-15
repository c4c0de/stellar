import { ImageResponse } from "next/og";
import { getReport } from "@/lib/store";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export default async function OgImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getReport(id);

  const stat = (label: string, value: string) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={{ fontSize: 26, color: "#97a0bd" }}>{label}</span>
      <span style={{ fontSize: 52, fontWeight: 800, color: "#fff" }}>{value}</span>
    </div>
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 70,
          background: "linear-gradient(135deg, #070a16 0%, #121933 100%)",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 40, fontWeight: 800, color: "#ff9f1c" }}>Stellar ☀️</span>
          <span style={{ fontSize: 26, color: "#97a0bd", maxWidth: 560, textAlign: "right" }}>
            {report ? report.geocode.formattedAddress.slice(0, 80) : "Rooftop solar report"}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span style={{ fontSize: 64, fontWeight: 800, color: "#fff" }}>
            See your roof power up.
          </span>
          {report && (
            <div style={{ display: "flex", gap: 80, marginTop: 30 }}>
              {stat("System", `${report.roof.systemSizeKw} kW`)}
              {stat("Save / month", inr(report.savings.monthlySavingsInr))}
              {stat("Payback", `${report.cost.paybackYears} yrs`)}
            </div>
          )}
        </div>

        <span style={{ fontSize: 24, color: "#97a0bd" }}>
          Real satellite data · KSEB savings · PM Surya Ghar subsidy · Kerala, India
        </span>
      </div>
    ),
    { ...size }
  );
}
