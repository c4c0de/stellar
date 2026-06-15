// Centralised, validated access to server-side environment variables.
// All API keys are server-only; none are exposed to the browser.

function read(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim().length > 0 ? v.trim() : undefined;
}

export const env = {
  /** Google Maps Platform key: Geocoding, Maps Static, Solar API. */
  googleMapsKey: read("GOOGLE_MAPS_API_KEY"),
  /** Optional separate key for Solar API if billed separately. */
  googleSolarKey: read("GOOGLE_SOLAR_API_KEY") ?? read("GOOGLE_MAPS_API_KEY"),
  /** Gemini (Google AI Studio) key for the AI beauty render. */
  geminiKey: read("GEMINI_API_KEY"),
  geminiImageModel: read("GEMINI_IMAGE_MODEL") ?? "gemini-3.1-flash-image",
  /** Chat model that powers the Hermes advisor agent. */
  geminiChatModel: read("GEMINI_CHAT_MODEL") ?? "gemini-2.5-flash",
  /** NREL key for the PVWatts production fallback (free). */
  nrelKey: read("NREL_API_KEY") ?? "DEMO_KEY",
  /** Public base URL for share links. */
  appUrl: read("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000",
  /** Resend email delivery (free tier). When unset, email is skipped gracefully. */
  resendKey: read("RESEND_API_KEY"),
  resendFrom: read("RESEND_FROM") ?? "Stellar <onboarding@resend.dev>",
  /** Optional internal address that receives a copy of every new lead. */
  leadNotifyEmail: read("LEAD_NOTIFY_EMAIL"),
  /** WhatsApp Cloud API (Meta) for sending report cards. No-op when unset. */
  whatsappToken: read("WHATSAPP_TOKEN"),
  whatsappPhoneId: read("WHATSAPP_PHONE_ID"),
  /** Password gate for the /admin leads dashboard. Admin disabled when unset. */
  adminPassword: read("ADMIN_PASSWORD"),
  /** Secret used to sign admin session cookies. Falls back to the password. */
  adminSessionSecret: read("ADMIN_SESSION_SECRET") ?? read("ADMIN_PASSWORD"),
};

export class MissingKeyError extends Error {
  constructor(public key: string) {
    super(`Missing required environment variable: ${key}`);
    this.name = "MissingKeyError";
  }
}

export function requireGoogleMaps(): string {
  if (!env.googleMapsKey) throw new MissingKeyError("GOOGLE_MAPS_API_KEY");
  return env.googleMapsKey;
}

export function requireGoogleSolar(): string {
  if (!env.googleSolarKey) throw new MissingKeyError("GOOGLE_SOLAR_API_KEY");
  return env.googleSolarKey;
}
