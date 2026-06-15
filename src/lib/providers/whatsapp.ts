import { env } from "@/lib/env";

/**
 * Send a WhatsApp text via Meta's WhatsApp Cloud API. No-ops (skipped) when
 * WHATSAPP_TOKEN / WHATSAPP_PHONE_ID are unset. For production marketing sends
 * you'll use approved template messages; this free-text path works inside the
 * 24-hour service window and for testing.
 */
export async function sendWhatsApp(opts: {
  to: string;
  text: string;
}): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  if (!env.whatsappToken || !env.whatsappPhoneId) return { sent: false, skipped: true };
  const to = opts.to.replace(/[^\d]/g, "");
  if (to.length < 10) return { sent: false, error: "invalid phone" };

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${env.whatsappPhoneId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.whatsappToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: opts.text.slice(0, 4000) },
        }),
      }
    );
    if (!res.ok) {
      const body = await res.text();
      return { sent: false, error: `WhatsApp ${res.status}: ${body.slice(0, 160)}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "send failed" };
  }
}
