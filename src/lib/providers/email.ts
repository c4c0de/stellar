import { env } from "@/lib/env";

const RESEND = "https://api.resend.com/emails";

export interface SendResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

/** Send an email via Resend. No-ops (skipped) when RESEND_API_KEY is unset. */
export async function sendEmail(opts: {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<SendResult> {
  if (!env.resendKey) return { sent: false, skipped: true };
  try {
    const res = await fetch(RESEND, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.resendFrom,
        to: Array.isArray(opts.to) ? opts.to : [opts.to],
        subject: opts.subject,
        html: opts.html,
        ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { sent: false, error: `Resend ${res.status}: ${body.slice(0, 160)}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "send failed" };
  }
}

export interface ReportEmailData {
  address?: string;
  systemSizeKw?: number;
  annualKwh?: number;
  monthlySavingsInr?: number;
  netCostInr?: number;
  paybackYears?: number;
  reportUrl?: string;
}

const inr = (n?: number) =>
  typeof n === "number" ? `₹${Math.round(n).toLocaleString("en-IN")}` : "—";

/** Branded HTML report-summary email for the homeowner. */
export function reportEmailHtml(d: ReportEmailData): string {
  const row = (label: string, value: string) =>
    `<tr>
       <td style="padding:10px 0;color:#97a0bd;font-size:14px">${label}</td>
       <td style="padding:10px 0;color:#0b1020;font-size:16px;font-weight:700;text-align:right">${value}</td>
     </tr>`;
  return `<!doctype html><html><body style="margin:0;background:#070a16;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <div style="background:linear-gradient(100deg,#ffd166,#ff9f1c 45%,#ff5d8f);border-radius:20px;padding:28px;text-align:center">
      <h1 style="margin:0;color:#0b1020;font-size:24px">Your Stellar solar report ☀️</h1>
      ${d.address ? `<p style="margin:8px 0 0;color:#3a2a00;font-size:14px">${d.address}</p>` : ""}
    </div>
    <div style="background:#fff;border-radius:20px;padding:24px;margin-top:16px">
      <table style="width:100%;border-collapse:collapse">
        ${row("Recommended system", d.systemSizeKw ? `${d.systemSizeKw} kW` : "—")}
        ${row("Generates / year", d.annualKwh ? `${Math.round(d.annualKwh).toLocaleString("en-IN")} kWh` : "—")}
        ${row("You save / month", inr(d.monthlySavingsInr))}
        ${row("Cost after subsidy", inr(d.netCostInr))}
        ${row("Payback period", d.paybackYears ? `${d.paybackYears} years` : "—")}
      </table>
      ${
        d.reportUrl
          ? `<a href="${d.reportUrl}" style="display:block;margin-top:20px;background:#0b1020;color:#fff;text-decoration:none;text-align:center;padding:14px;border-radius:12px;font-weight:700">View your full interactive report →</a>`
          : ""
      }
      <p style="margin:18px 0 0;color:#97a0bd;font-size:12px;line-height:1.5">
        Estimates for Kerala, India using KSEB tariffs and the PM Surya Ghar subsidy.
        Confirm exact figures with a certified installer. We'll connect you with vetted
        installers near you shortly.
      </p>
    </div>
    <p style="text-align:center;color:#5b6480;font-size:12px;margin-top:16px">Stellar — see your roof power up</p>
  </div></body></html>`;
}
