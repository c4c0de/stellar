import { env } from "@/lib/env";
import { REGION_LABEL, TARIFF_NAME } from "@/lib/config/india";
import { batteryEstimate, loanEmi, recomputeForSize } from "@/lib/engine/finance";
import type { SolarReport } from "@/lib/types";

const GENAI = "https://generativelanguage.googleapis.com/v1beta/models";

export interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** Compact, factual grounding the agent must answer from. */
function reportContext(r: SolarReport): string {
  return [
    `Address: ${r.geocode.formattedAddress}`,
    `Region: ${REGION_LABEL}; Tariff: ${TARIFF_NAME}; Data source: ${r.roof.dataSource}`,
    `Recommended system: ${r.roof.systemSizeKw} kW (${r.roof.panelCount} panels @ ${r.roof.panelWattage}W)`,
    `Annual generation: ${r.roof.annualProductionKwh} kWh (~${Math.round(r.roof.annualProductionKwh / 12)} kWh/month)`,
    `Household use: ${r.savings.monthlyConsumptionKwh} kWh/month`,
    `KSEB bill now: ${inr(r.savings.billBeforeInr)}/mo → with solar: ${inr(r.savings.billAfterInr)}/mo (save ${inr(r.savings.monthlySavingsInr)}/mo, ${inr(r.savings.annualSavingsInr)}/yr)`,
    `System cost: ${inr(r.cost.grossCostInr)}; PM Surya Ghar subsidy: ${inr(r.cost.centralSubsidyInr)}; net cost: ${inr(r.cost.netCostInr)}`,
    `Payback: ${r.cost.paybackYears} years; 25-yr savings: ${inr(r.savings.lifetimeSavingsInr)}; CO2 avoided: ${r.savings.annualCo2OffsetKg} kg/yr`,
    r.assumptions.notes.length ? `Notes: ${r.assumptions.notes.join(" ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export type HermesMode = "advisor" | "owner";

const SHARED_FACTS = (r: SolarReport) => `This is the solar report in question:

${reportContext(r)}

Number rules:
- Use ONLY the figures above for the recommended system's savings/cost/payback. For any "what if" (different size, battery, loan/EMI), CALL the matching tool — never guess those numbers.
- You MAY use common-knowledge appliance power figures for practical guidance (e.g. a 1.5-ton AC ≈ 1.5 kW, fridge ≈ 0.15 kW, fan ≈ 0.07 kW), flagged as typical estimates.
- The subsidy is the central PM Surya Ghar scheme; net metering credits exported units.`;

const SYSTEM = (r: SolarReport, mode: HermesMode) =>
  mode === "owner"
    ? `You are Hermes, the private AI assistant for the owner of the Stellar rooftop-solar business in ${REGION_LABEL}. You help the owner work a sales lead.

${SHARED_FACTS(r)}

You can: answer the owner's questions, DRAFT friendly outreach (WhatsApp/email/SMS) to this homeowner in English or Malayalam, summarise the pitch, suggest the best system/financing angle, and anticipate likely objections + how to handle them. Be concise, practical, and ready-to-send when drafting.`
    : `You are Hermes, a friendly, honest rooftop-solar advisor for homeowners in ${REGION_LABEL}, answering questions about THIS home's report.

${SHARED_FACTS(r)}

- Be concise and concrete. Use ₹ and kWh. 2–4 sentences unless asked for detail.
- Reply in the user's language (English / Malayalam / Hindi).
- You are not a hard salesperson. If solar is a weak fit, say so honestly.`;

const TOOLS = [
  {
    function_declarations: [
      {
        name: "resize_system",
        description: "Recompute savings, cost, and payback for a different system size in kW.",
        parameters: {
          type: "object",
          properties: { size_kw: { type: "number", description: "New system size in kW" } },
          required: ["size_kw"],
        },
      },
      {
        name: "battery_backup",
        description: "Estimate cost and backup hours for adding a Li-ion battery.",
        parameters: {
          type: "object",
          properties: {
            capacity_kwh: { type: "number", description: "Battery capacity in kWh" },
            essential_load_kw: { type: "number", description: "Load to back up in kW (optional)" },
          },
          required: ["capacity_kwh"],
        },
      },
      {
        name: "loan_emi",
        description: "Compute monthly EMI for financing the system. Defaults to the net cost and PM Surya Ghar loan terms.",
        parameters: {
          type: "object",
          properties: {
            principal_inr: { type: "number", description: "Loan amount in ₹ (optional; defaults to net cost)" },
            annual_rate_pct: { type: "number", description: "Annual interest % (optional)" },
            years: { type: "number", description: "Tenure in years (optional)" },
          },
        },
      },
    ],
  },
];

function runTool(name: string, args: Record<string, number>, report: SolarReport) {
  switch (name) {
    case "resize_system":
      return recomputeForSize(report, Math.max(0.5, Number(args.size_kw)));
    case "battery_backup":
      return batteryEstimate(Math.max(0.5, Number(args.capacity_kwh)), args.essential_load_kw);
    case "loan_emi":
      return loanEmi(
        args.principal_inr ?? report.cost.netCostInr,
        args.annual_rate_pct,
        args.years
      );
    default:
      return { error: "unknown tool" };
  }
}

type Part =
  | { text: string }
  | { functionCall: { name: string; args: Record<string, number> } }
  | { functionResponse: { name: string; response: Record<string, unknown> } };

interface Content {
  role: "user" | "model";
  parts: Part[];
}

/**
 * Run one Hermes turn: grounded answer with optional tool calls.
 * Powered by Gemini (the existing key). Returns the assistant's reply text.
 */
export async function askHermes(
  report: SolarReport,
  history: ChatMessage[],
  mode: HermesMode = "advisor"
): Promise<string> {
  if (!env.geminiKey) throw new Error("Hermes is not configured (GEMINI_API_KEY).");

  const contents: Content[] = history.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const url = `${GENAI}/${env.geminiChatModel}:generateContent?key=${env.geminiKey}`;

  for (let i = 0; i < 5; i++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM(report, mode) }] },
        tools: TOOLS,
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
      }),
      cache: "no-store",
    });

    if (res.status === 429) {
      throw new Error("Hermes is busy (AI quota reached). Please try again in a moment.");
    }
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Hermes error ${res.status}: ${t.slice(0, 160)}`);
    }

    const data = await res.json();
    const parts: Part[] = data?.candidates?.[0]?.content?.parts ?? [];
    const calls = parts.filter(
      (p): p is { functionCall: { name: string; args: Record<string, number> } } =>
        "functionCall" in p
    );

    if (calls.length === 0) {
      const text = parts
        .map((p) => ("text" in p ? p.text : ""))
        .join("")
        .trim();
      return text || "Sorry, I couldn't answer that — could you rephrase?";
    }

    // Execute tool calls and feed results back.
    contents.push({ role: "model", parts: calls });
    contents.push({
      role: "user",
      parts: calls.map((c) => ({
        functionResponse: {
          name: c.functionCall.name,
          response: runTool(c.functionCall.name, c.functionCall.args ?? {}, report) as Record<
            string,
            unknown
          >,
        },
      })),
    });
  }

  return "That needed a few too many steps — could you ask it a simpler way?";
}
