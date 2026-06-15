"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [bill, setBill] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (address.trim().length < 3) return;
    const params = new URLSearchParams({ address: address.trim() });
    if (bill) params.set("bill", bill);
    router.push(`/report?${params.toString()}`);
  }

  return (
    <form
      onSubmit={submit}
      className={`glass rounded-2xl p-2 ${compact ? "" : "glow"} flex flex-col sm:flex-row gap-2`}
    >
      <input
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="Enter your home address (e.g. Kochi, Kerala 682001)"
        className="flex-1 bg-transparent px-4 py-3 text-ink placeholder:text-muted/70 outline-none"
        autoComplete="street-address"
      />
      <div className="flex gap-2">
        <input
          value={bill}
          onChange={(e) => setBill(e.target.value.replace(/[^0-9]/g, ""))}
          placeholder="Monthly bill ₹"
          inputMode="numeric"
          className="w-32 bg-transparent px-4 py-3 text-ink placeholder:text-muted/70 outline-none border-l border-white/10"
        />
        <button
          type="submit"
          className="solar-bg text-space font-semibold rounded-xl px-5 py-3 whitespace-nowrap transition-transform hover:scale-[1.03] active:scale-95"
        >
          See my solar
        </button>
      </div>
    </form>
  );
}
