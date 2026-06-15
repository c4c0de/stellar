"use client";

import { useState } from "react";

export function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "Login failed.");
      }
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="glass glow rounded-3xl p-8 max-w-sm mx-auto mt-32">
      <h1 className="text-xl font-semibold">Stellar admin</h1>
      <p className="mt-1 text-sm text-muted">Enter the admin password to view leads.</p>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        className="mt-4 w-full glass rounded-xl px-4 py-3 outline-none"
        autoFocus
      />
      <button
        type="submit"
        disabled={busy}
        className="mt-3 w-full solar-bg text-space font-semibold rounded-xl px-4 py-3 disabled:opacity-60"
      >
        {busy ? "Checking…" : "Enter"}
      </button>
      {error && <p className="mt-3 text-sm text-solar-3">{error}</p>}
    </form>
  );
}
