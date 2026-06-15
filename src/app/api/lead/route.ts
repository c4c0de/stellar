import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { reportEmailHtml, sendEmail } from "@/lib/providers/email";
import { sendWhatsApp } from "@/lib/providers/whatsapp";
import { saveLead } from "@/lib/store";

export const runtime = "nodejs";

const Body = z.object({
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  address: z.string().max(300).optional(),
  systemSizeKw: z.number().optional(),
  annualKwh: z.number().optional(),
  monthlySavingsInr: z.number().optional(),
  netCostInr: z.number().optional(),
  paybackYears: z.number().optional(),
  reportId: z.string().max(64).optional(),
  referrer: z.string().max(64).optional(),
  reportUrl: z.string().max(1000).optional(),
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
  }

  const record = { ...parsed, createdAt: new Date().toISOString() };
  try {
    await saveLead(record);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  // Send the homeowner their report summary (best-effort; never blocks success).
  const emailRes = await sendEmail({
    to: parsed.email,
    subject: "Your Stellar solar report ☀️",
    html: reportEmailHtml(parsed),
    replyTo: env.leadNotifyEmail,
  });

  // Send the report card over WhatsApp too, if a phone was given.
  if (parsed.phone) {
    await sendWhatsApp({
      to: parsed.phone,
      text: `Your Stellar solar report ☀️\n${parsed.systemSizeKw ?? ""} kW system, save ~₹${Math.round(
        parsed.monthlySavingsInr ?? 0
      ).toLocaleString("en-IN")}/month.\nView: ${parsed.reportUrl ?? env.appUrl}`,
    });
  }

  // Notify the business of the new lead, if configured.
  if (env.leadNotifyEmail) {
    await sendEmail({
      to: env.leadNotifyEmail,
      subject: `New solar lead: ${parsed.address ?? parsed.email}`,
      html: `<pre style="font-family:monospace">${JSON.stringify(record, null, 2)}</pre>`,
      replyTo: parsed.email,
    });
  }

  return NextResponse.json({ ok: true, emailed: emailRes.sent });
}
