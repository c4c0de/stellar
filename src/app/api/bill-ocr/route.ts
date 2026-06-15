import { NextResponse } from "next/server";
import { extractBill } from "@/lib/providers/billOcr";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: Request) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const dataUrl: string = body?.dataUrl ?? "";
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return NextResponse.json({ error: "Send an image data URL." }, { status: 400 });

  const mime = match[1];
  const base64 = match[2];
  if (!/^image\/|^application\/pdf$/.test(mime)) {
    return NextResponse.json({ error: "Upload an image or PDF." }, { status: 400 });
  }
  if (base64.length * 0.75 > MAX_BYTES) {
    return NextResponse.json({ error: "File too large (max 8 MB)." }, { status: 413 });
  }

  try {
    const bill = await extractBill(base64, mime);
    return NextResponse.json(bill);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bill OCR failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
