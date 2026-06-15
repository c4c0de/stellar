import { env } from "@/lib/env";

const GENAI = "https://generativelanguage.googleapis.com/v1beta/models";

async function fetchAsBase64(url: string): Promise<{ data: string; mime: string }> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not load base image (${res.status}).`);
  const mime = res.headers.get("content-type") ?? "image/png";
  const buf = Buffer.from(await res.arrayBuffer());
  return { data: buf.toString("base64"), mime };
}

/**
 * Produce a photorealistic "beauty" render: take the rooftop satellite image
 * and have Gemini paint a realistic solar installation onto it. Returns a
 * data URL (base64 PNG). Throws if GEMINI_API_KEY is not set.
 */
export async function generateBeautyRender(opts: {
  baseImageUrl: string;
  panelCount: number;
  systemSizeKw: number;
}): Promise<string> {
  if (!env.geminiKey) throw new Error("GEMINI_API_KEY is not configured.");
  const base = await fetchAsBase64(opts.baseImageUrl);

  const prompt =
    `This is a top-down satellite photo of a residential rooftop in India. ` +
    `Render a photorealistic visualization of a ${opts.systemSizeKw.toFixed(1)} kW ` +
    `rooftop solar installation (~${opts.panelCount} dark monocrystalline panels) ` +
    `neatly arranged in rows on the most sun-facing roof surfaces. Match the roof ` +
    `geometry, perspective, shadows and lighting exactly. Keep everything else ` +
    `(trees, neighbouring buildings, ground) unchanged and realistic. Output only the image.`;

  const body = {
    contents: [
      {
        parts: [
          { inline_data: { mime_type: base.mime, data: base.data } },
          { text: prompt },
        ],
      },
    ],
    generationConfig: { responseModalities: ["IMAGE"] },
  };

  const url = `${GENAI}/${env.geminiImageModel}:generateContent?key=${env.geminiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (res.status === 429) {
    throw new Error(
      "AI render quota reached for now. The panel-layout tab still shows your exact layout — try the AI render again later, or enable billing on the Gemini key."
    );
  }
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Gemini render failed ${res.status}: ${t.slice(0, 200)}`);
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  for (const p of parts) {
    const inline = p.inline_data ?? p.inlineData;
    if (inline?.data) {
      return `data:${inline.mime_type ?? inline.mimeType ?? "image/png"};base64,${inline.data}`;
    }
  }
  throw new Error("Gemini returned no image.");
}
