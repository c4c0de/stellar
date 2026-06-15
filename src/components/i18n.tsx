"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Lang = "en" | "ml";

const dict: Record<Lang, Record<string, string>> = {
  en: {
    "landing.badge": "☀️ Real satellite data · No salesperson · Free to try",
    "landing.title_a": "See your roof",
    "landing.title_b": "power up",
    "landing.subtitle":
      "Type your address and watch your home go solar — exact panel layout, how many units you'll generate, how much your electricity bill drops, and what it costs after subsidy.",
    "landing.tip":
      "Search, use your location, or drop a pin on your exact roof. Add your monthly bill for a personalised estimate.",
    "landing.stat_subsidy": "Max PM Surya Ghar subsidy",
    "landing.stat_payback": "Typical payback in Kerala",
    "landing.stat_life": "Panel lifetime",
    "landing.how": "How it works",
    "landing.step1_t": "Find your roof",
    "landing.step1_b":
      "We pull real satellite imagery and Google's rooftop solar data for your exact address.",
    "landing.step2_t": "See it with solar",
    "landing.step2_b":
      "An accurate panel layout plus a photorealistic render of your home with panels installed.",
    "landing.step3_t": "Know your numbers",
    "landing.step3_b":
      "KSEB bill savings, cost after PM Surya Ghar subsidy, payback period, and 25-year returns.",
    "landing.footer": "Estimates only — confirm with a certified installer.",
    "landing.sample": "Try a sample report →",
    "report.bill_title": "Your KSEB bill, before vs after",
    "report.cost_title": "What it costs",
    "report.finance_title": "Finance it with EMIs",
    "report.impact_title": "Your climate impact",
    "report.system": "Recommended system",
    "report.generates": "Generates / year",
    "report.save_month": "You save / month",
    "report.payback": "Payback",
  },
  ml: {
    "landing.badge": "☀️ യഥാർത്ഥ സാറ്റലൈറ്റ് ഡാറ്റ · സെയിൽസ്മാൻ ഇല്ല · സൗജന്യം",
    "landing.title_a": "നിങ്ങളുടെ മേൽക്കൂര",
    "landing.title_b": "സൗരോർജ്ജമാകട്ടെ",
    "landing.subtitle":
      "നിങ്ങളുടെ വിലാസം നൽകൂ, വീട് സൗരോർജ്ജത്തിലേക്ക് മാറുന്നത് കാണൂ — കൃത്യമായ പാനൽ വിന്യാസം, എത്ര യൂണിറ്റ് ഉത്പാദിപ്പിക്കും, വൈദ്യുതി ബിൽ എത്ര കുറയും, സബ്സിഡിക്ക് ശേഷം ചെലവ് എത്ര.",
    "landing.tip":
      "തിരയൂ, ലൊക്കേഷൻ ഉപയോഗിക്കൂ, അല്ലെങ്കിൽ മേൽക്കൂരയിൽ പിൻ ഇടൂ. കൃത്യമായ കണക്കിന് പ്രതിമാസ ബിൽ ചേർക്കൂ.",
    "landing.stat_subsidy": "പരമാവധി PM സൂര്യ ഘർ സബ്സിഡി",
    "landing.stat_payback": "കേരളത്തിലെ സാധാരണ തിരിച്ചടവ് കാലം",
    "landing.stat_life": "പാനൽ ആയുസ്സ്",
    "landing.how": "എങ്ങനെ പ്രവർത്തിക്കുന്നു",
    "landing.step1_t": "നിങ്ങളുടെ മേൽക്കൂര കണ്ടെത്തുക",
    "landing.step1_b":
      "നിങ്ങളുടെ കൃത്യമായ വിലാസത്തിന് യഥാർത്ഥ സാറ്റലൈറ്റ് ചിത്രങ്ങളും Google-ന്റെ സൗരോർജ്ജ ഡാറ്റയും ഞങ്ങൾ എടുക്കുന്നു.",
    "landing.step2_t": "സൗരോർജ്ജത്തോടെ കാണുക",
    "landing.step2_b":
      "കൃത്യമായ പാനൽ വിന്യാസവും പാനലുകൾ സ്ഥാപിച്ച വീടിന്റെ യഥാർത്ഥ ചിത്രവും.",
    "landing.step3_t": "നിങ്ങളുടെ കണക്കുകൾ അറിയുക",
    "landing.step3_b":
      "KSEB ബിൽ ലാഭം, PM സൂര്യ ഘർ സബ്സിഡിക്ക് ശേഷമുള്ള ചെലവ്, തിരിച്ചടവ് കാലം, 25 വർഷത്തെ ലാഭം.",
    "landing.footer": "കണക്കുകൾ ഏകദേശം മാത്രം — സർട്ടിഫൈഡ് ഇൻസ്റ്റാളറുമായി ഉറപ്പാക്കുക.",
    "landing.sample": "ഒരു സാമ്പിൾ റിപ്പോർട്ട് കാണൂ →",
    "report.bill_title": "നിങ്ങളുടെ KSEB ബിൽ — മുമ്പും ശേഷവും",
    "report.cost_title": "ചെലവ് എത്ര",
    "report.finance_title": "EMI വഴി ധനസഹായം",
    "report.impact_title": "നിങ്ങളുടെ പരിസ്ഥിതി സംഭാവന",
    "report.system": "ശുപാർശ ചെയ്ത സിസ്റ്റം",
    "report.generates": "വർഷം ഉത്പാദനം",
    "report.save_month": "പ്രതിമാസം ലാഭം",
    "report.payback": "തിരിച്ചടവ്",
  },
};

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const LangCtx = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => k });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem("stellar_lang");
    if (saved === "ml" || saved === "en") {
      // Defer out of the effect body to avoid a synchronous setState-in-effect.
      setTimeout(() => setLangState(saved), 0);
    }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("stellar_lang", l);
      document.cookie = `stellar_lang=${l};path=/;max-age=31536000`;
    } catch {
      /* ignore */
    }
  }, []);

  const t = useCallback((key: string) => dict[lang][key] ?? dict.en[key] ?? key, [lang]);

  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}

export const useT = () => useContext(LangCtx);

export function LanguageToggle() {
  const { lang, setLang } = useT();
  return (
    <div className="glass rounded-full p-0.5 flex text-xs no-print">
      {(["en", "ml"] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`rounded-full px-3 py-1 transition-colors ${
            lang === l ? "solar-bg text-space font-semibold" : "text-muted hover:text-ink"
          }`}
        >
          {l === "en" ? "EN" : "മല"}
        </button>
      ))}
    </div>
  );
}
