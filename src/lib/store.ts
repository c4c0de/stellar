// Persistence for reports + leads.
//
// Backend selection:
//   - If SUPABASE_URL + SUPABASE_SERVICE_KEY are set, uses Supabase (Postgres).
//   - Otherwise falls back to local JSON files under .data/ (dev / single-node).
//
// Tables expected in Supabase (create once):
//   reports(id text primary key, data jsonb, created_at timestamptz default now())
//   leads(id uuid default gen_random_uuid() primary key, data jsonb, created_at timestamptz default now())

import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { SolarReport } from "@/lib/types";

const SUPABASE_URL = process.env.SUPABASE_URL?.trim();
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY?.trim();
const useSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

const DATA_DIR = path.join(process.cwd(), ".data");
const REPORTS_DIR = path.join(DATA_DIR, "reports");
const LEADS_FILE = path.join(DATA_DIR, "leads.jsonl");

function sbHeaders() {
  return {
    apikey: SUPABASE_KEY as string,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };
}

// ── Reports ──────────────────────────────────────────────────────────
export async function saveReport(report: SolarReport): Promise<void> {
  if (useSupabase) {
    await fetch(`${SUPABASE_URL}/rest/v1/reports`, {
      method: "POST",
      headers: { ...sbHeaders(), Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ id: report.id, data: report }),
    });
    return;
  }
  await fs.mkdir(REPORTS_DIR, { recursive: true });
  await fs.writeFile(
    path.join(REPORTS_DIR, `${report.id}.json`),
    JSON.stringify(report),
    "utf8"
  );
}

export async function getReport(id: string): Promise<SolarReport | null> {
  // Guard against path traversal in the file backend.
  if (!/^[a-zA-Z0-9-]+$/.test(id)) return null;
  if (useSupabase) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=data`,
      { headers: sbHeaders(), cache: "no-store" }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return rows?.[0]?.data ?? null;
  }
  try {
    const raw = await fs.readFile(path.join(REPORTS_DIR, `${id}.json`), "utf8");
    return JSON.parse(raw) as SolarReport;
  } catch {
    return null;
  }
}

// ── Leads ────────────────────────────────────────────────────────────
export interface LeadRecord {
  id?: string;
  email: string;
  phone?: string;
  address?: string;
  systemSizeKw?: number;
  annualKwh?: number;
  netCostInr?: number;
  monthlySavingsInr?: number;
  paybackYears?: number;
  reportId?: string;
  referrer?: string;
  reportUrl?: string;
  createdAt: string;
  [k: string]: unknown;
}

export async function saveLead(lead: LeadRecord): Promise<void> {
  if (!lead.id) lead.id = randomUUID();
  if (useSupabase) {
    await fetch(`${SUPABASE_URL}/rest/v1/leads`, {
      method: "POST",
      headers: sbHeaders(),
      body: JSON.stringify({ data: lead }),
    });
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.appendFile(LEADS_FILE, JSON.stringify(lead) + "\n", "utf8");
}

export async function listLeads(limit = 200): Promise<LeadRecord[]> {
  if (useSupabase) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/leads?select=data&order=created_at.desc&limit=${limit}`,
      { headers: sbHeaders(), cache: "no-store" }
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return (rows ?? []).map((r: { data: LeadRecord }) => r.data);
  }
  try {
    const raw = await fs.readFile(LEADS_FILE, "utf8");
    return raw
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as LeadRecord)
      .reverse()
      .slice(0, limit);
  } catch {
    return [];
  }
}

export const storageBackend = useSupabase ? "supabase" : "file";
