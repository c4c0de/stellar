"use client";

import { useEffect } from "react";

/**
 * Captures a ?ref=<reportId> referral token from the URL and persists it, so a
 * visitor who arrives via someone's shared report is attributed when they later
 * submit their own enquiry. Renders nothing.
 */
export function RefCapture() {
  useEffect(() => {
    try {
      const ref = new URLSearchParams(window.location.search).get("ref");
      if (ref) localStorage.setItem("stellar_ref", ref.slice(0, 64));
    } catch {
      /* ignore */
    }
  }, []);
  return null;
}
