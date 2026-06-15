import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

export const ADMIN_COOKIE = "stellar_session";
const SESSION_TTL_SEC = 8 * 60 * 60; // 8 hours

function secret(): string {
  return env.adminSessionSecret ?? "";
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

/** Create a signed, expiring session token. The password is never stored. */
export function createSession(): string {
  const exp = Date.now() + SESSION_TTL_SEC * 1000;
  const data = `v1.${exp}`;
  return `${data}.${sign(data)}`;
}

/** Verify a session token: signature must match and it must not be expired. */
export function verifySession(token: string | undefined): boolean {
  if (!token || !secret()) return false;
  const idx = token.lastIndexOf(".");
  if (idx < 0) return false;
  const data = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = sign(data);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  } catch {
    return false;
  }
  const exp = Number(data.split(".")[1]);
  return Number.isFinite(exp) && exp > Date.now();
}

/** Constant-time password comparison. */
export function passwordMatches(input: string): boolean {
  const pw = env.adminPassword;
  if (!pw) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(pw);
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** True only when admin is enabled and the request carries a valid session. */
export async function isAdmin(): Promise<boolean> {
  if (!env.adminPassword) return false;
  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  return verifySession(value);
}
