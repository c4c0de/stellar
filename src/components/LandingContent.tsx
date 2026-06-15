"use client";

import Link from "next/link";
import { LocationPicker } from "@/components/LocationPicker";
import { LanguageToggle, useT } from "@/components/i18n";

const STATS = [
  { value: "₹78,000", key: "landing.stat_subsidy" },
  { value: "3–5 yrs", key: "landing.stat_payback" },
  { value: "25 yrs", key: "landing.stat_life" },
];

export function LandingContent() {
  const { t } = useT();
  const steps = [
    { t: t("landing.step1_t"), b: t("landing.step1_b") },
    { t: t("landing.step2_t"), b: t("landing.step2_b") },
    { t: t("landing.step3_t"), b: t("landing.step3_b") },
  ];

  return (
    <main className="flex-1">
      <header className="mx-auto max-w-6xl px-6 py-6 flex items-center justify-between">
        <span className="text-xl font-bold tracking-tight solar-text">Stellar</span>
        <LanguageToggle />
      </header>

      <section className="mx-auto max-w-4xl px-6 pt-12 pb-16 text-center">
        <p className="animate-in inline-block rounded-full glass px-4 py-1.5 text-sm text-muted mb-6">
          {t("landing.badge")}
        </p>
        <h1 className="animate-in text-5xl sm:text-6xl font-bold tracking-tight leading-tight">
          {t("landing.title_a")} <span className="solar-text">{t("landing.title_b")}</span>.
        </h1>
        <p className="animate-in mt-5 text-lg text-muted max-w-2xl mx-auto">
          {t("landing.subtitle")}
        </p>
        <div className="animate-in mt-9 max-w-2xl mx-auto">
          <LocationPicker />
          <p className="mt-3 text-xs text-muted">{t("landing.tip")}</p>
        </div>

        <div className="mt-14 grid grid-cols-3 gap-4 max-w-2xl mx-auto">
          {STATS.map((s) => (
            <div key={s.key} className="glass rounded-2xl p-4">
              <div className="text-2xl font-bold solar-text">{s.value}</div>
              <div className="mt-1 text-xs text-muted">{t(s.key)}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12">
        <h2 className="text-center text-2xl font-semibold mb-10">{t("landing.how")}</h2>
        <div className="grid sm:grid-cols-3 gap-5">
          {steps.map((s, i) => (
            <div key={i} className="glass rounded-2xl p-6">
              <div className="solar-bg text-space w-9 h-9 rounded-xl grid place-items-center font-bold">
                {i + 1}
              </div>
              <h3 className="mt-4 font-semibold text-lg">{s.t}</h3>
              <p className="mt-2 text-sm text-muted">{s.b}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 py-10 mt-8 border-t border-white/10 text-sm text-muted flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>© {new Date().getFullYear()} Stellar. {t("landing.footer")}</span>
        <Link
          href="/report?address=Thiruvananthapuram%2C%20Kerala"
          className="solar-text hover:underline"
        >
          {t("landing.sample")}
        </Link>
      </footer>
    </main>
  );
}
