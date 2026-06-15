"use client";

import Link from "next/link";

export function AdminNav({ active }: { active: "enquiries" | "scan" }) {
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin";
  }
  const tab = (href: string, label: string, key: string) => (
    <Link
      href={href}
      className={`rounded-xl px-3 py-2 text-sm transition-colors ${
        active === key ? "solar-bg text-space font-semibold" : "glass hover:bg-white/10"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold solar-text">Stellar · Owner portal</h1>
        <p className="text-sm text-muted">Private — leads, prospecting &amp; Hermes</p>
      </div>
      <div className="flex items-center gap-2">
        {tab("/admin", "Enquiries", "enquiries")}
        {tab("/admin/scan", "Prospect scan", "scan")}
        <button onClick={logout} className="glass rounded-xl px-3 py-2 text-sm hover:bg-white/10">
          Log out
        </button>
      </div>
    </div>
  );
}
