"use client";

import { useState } from "react";

export function ShareBar({ address, reportId }: { address: string; reportId?: string }) {
  const [copied, setCopied] = useState(false);

  const url =
    typeof window !== "undefined"
      ? reportId
        ? `${window.location.origin}/report/${reportId}?ref=${reportId}`
        : window.location.href
      : "";
  const text = `Check out the rooftop solar report for ${address} on Stellar ☀️`;

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Stellar solar report", text, url });
        return;
      } catch {
        /* user dismissed — fall through to copy */
      }
    }
    copy();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;

  return (
    <div className="flex items-center gap-2 no-print">
      <button
        type="button"
        onClick={share}
        className="glass rounded-xl px-3 py-2 text-sm hover:bg-white/10 transition-colors"
        title="Share this report"
      >
        {copied ? "✓ Link copied" : "↗ Share"}
      </button>
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className="glass rounded-xl px-3 py-2 text-sm hover:bg-white/10 transition-colors"
        title="Share on WhatsApp"
      >
        WhatsApp
      </a>
      <button
        type="button"
        onClick={() => window.print()}
        className="solar-bg text-space font-semibold rounded-xl px-3 py-2 text-sm transition-transform hover:scale-[1.03] active:scale-95"
        title="Download as PDF"
      >
        ⤓ Download PDF
      </button>
    </div>
  );
}
