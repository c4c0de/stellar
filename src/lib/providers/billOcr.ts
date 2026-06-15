import { env } from "@/lib/env";

const GENAI = "https://generativelanguage.googleapis.com/v1beta/models";

export interface BillData {
  monthlyUnitsKwh: number | null;
  billAmountInr: number | null;
  consumerNumber: string | null;
  sanctionedLoadKw: number | null;
}

/**
 * Extract structured fields from a photo/PDF of an Indian electricity bill
 * (KSEB and similar) using Gemini vision with a strict JSON schema.
 */
export async function extractBill(imageBase64: string, mime: string): Promise<BillData> {
  if (!env.geminiKey) throw new Error("Bill reading is not configured (GEMINI_API_KEY).");

  const body = {
    contents: [
      {
        parts: [
          { inline_data: { mime_type: mime, data: imageBase64 } },
          {
            text:
              "Extract these fields from this Indian electricity bill. Use the monthly " +
              "consumption in units (kWh). If a value is absent, use null. Do not guess.",
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "object",
        properties: {
          monthlyUnitsKwh: { type: "number", nullable: true },
          billAmountInr: { type: "number", nullable: true },
          consumerNumber: { type: "string", nullable: true },
          sanctionedLoadKw: { type: "number", nullable: true },
        },
      },
    },
  };

  const res = await fetch(`${GENAI}/${env.geminiChatModel}:generateContent?key=${env.geminiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (res.status === 429) throw new Error("Bill-reading quota reached. Enter your bill manually for now.");
  if (!res.ok) throw new Error(`Bill OCR failed ${res.status}`);

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  try {
    const parsed = JSON.parse(text);
    return {
      monthlyUnitsKwh: numOrNull(parsed.monthlyUnitsKwh),
      billAmountInr: numOrNull(parsed.billAmountInr),
      consumerNumber: parsed.consumerNumber ? String(parsed.consumerNumber) : null,
      sanctionedLoadKw: numOrNull(parsed.sanctionedLoadKw),
    };
  } catch {
    throw new Error("Couldn't read that bill — try a clearer photo or enter it manually.");
  }
}

function numOrNull(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}
