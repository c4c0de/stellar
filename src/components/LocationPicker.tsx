"use client";

import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Suggestion } from "@/lib/providers/places";

const BROWSER_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ?? "";
const KERALA = { lat: 10.0, lng: 76.4 };

interface Selected {
  lat: number;
  lng: number;
  formattedAddress: string;
}

export function LocationPicker() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [bill, setBill] = useState("");
  const [units, setUnits] = useState("");
  const [geoBusy, setGeoBusy] = useState(false);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // --- read an uploaded electricity bill and auto-fill consumption ---
  async function onBillFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setOcrBusy(true);
    setStatus("Reading your bill…");
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("read failed"));
        r.readAsDataURL(file);
      });
      const res = await fetch("/api/bill-ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't read the bill.");
      if (data.monthlyUnitsKwh) setUnits(String(Math.round(data.monthlyUnitsKwh)));
      if (data.billAmountInr) setBill(String(Math.round(data.billAmountInr)));
      if (data.monthlyUnitsKwh || data.billAmountInr) {
        setStatus(
          `Got it — ${data.monthlyUnitsKwh ? `${Math.round(data.monthlyUnitsKwh)} units` : `₹${Math.round(data.billAmountInr)}`} from your bill.`
        );
      } else {
        setStatus("Couldn't find usage on that bill — enter it manually.");
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Couldn't read the bill.");
    } finally {
      setOcrBusy(false);
    }
  }

  // --- reverse geocode helper (for drag + geolocation) ---
  const reverse = useCallback(async (lat: number, lng: number) => {
    try {
      const res = await fetch(`/api/reverse?lat=${lat}&lng=${lng}`);
      const data = await res.json();
      return (data.formattedAddress as string) || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    } catch {
      return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    }
  }, []);

  // --- place / move the pin and recentre the map ---
  const placePin = useCallback((lat: number, lng: number, address: string) => {
    setSelected({ lat, lng, formattedAddress: address });
    setQuery(address);
    const map = mapRef.current;
    const marker = markerRef.current;
    if (map && marker) {
      const pos = { lat, lng };
      marker.setPosition(pos);
      marker.setVisible(true);
      map.panTo(pos);
      map.setZoom(20);
    }
  }, []);

  // --- initialise the interactive satellite map once ---
  useEffect(() => {
    if (!BROWSER_KEY || !mapDivRef.current) return;
    let cancelled = false;
    setOptions({ key: BROWSER_KEY, v: "weekly" });
    importLibrary("maps")
      .then(async ({ Map }) => {
        await importLibrary("marker");
        if (cancelled || !mapDivRef.current) return;
        const map = new Map(mapDivRef.current, {
          center: KERALA,
          zoom: 7,
          mapTypeId: "satellite",
          tilt: 0,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "greedy",
        });
        const marker = new google.maps.Marker({
          map,
          draggable: true,
          visible: false,
        });
        mapRef.current = map;
        markerRef.current = marker;

        marker.addListener("dragend", async () => {
          const p = marker.getPosition();
          if (!p) return;
          const addr = await reverse(p.lat(), p.lng());
          setSelected({ lat: p.lat(), lng: p.lng(), formattedAddress: addr });
          setQuery(addr);
        });
        map.addListener("click", async (e: google.maps.MapMouseEvent) => {
          if (!e.latLng) return;
          const lat = e.latLng.lat();
          const lng = e.latLng.lng();
          marker.setPosition({ lat, lng });
          marker.setVisible(true);
          const addr = await reverse(lat, lng);
          setSelected({ lat, lng, formattedAddress: addr });
          setQuery(addr);
        });
      })
      .catch(() => setStatus("Map couldn't load — you can still search by address."));
    return () => {
      cancelled = true;
    };
  }, [reverse]);

  // --- debounced autocomplete (all setState runs inside the timer callback) ---
  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    const q = query.trim();
    debounce.current = setTimeout(async () => {
      if (q.length < 3 || query === selected?.formattedAddress) {
        setSuggestions([]);
        return;
      }
      try {
        const res = await fetch(`/api/places/autocomplete?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setSuggestions(data.suggestions ?? []);
        setOpen(true);
      } catch {
        setSuggestions([]);
      }
    }, 250);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [query, selected]);

  async function chooseSuggestion(s: Suggestion) {
    setOpen(false);
    setStatus(null);
    try {
      const res = await fetch(`/api/places/details?id=${encodeURIComponent(s.placeId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error();
      placePin(data.lat, data.lng, data.formattedAddress || `${s.primary} ${s.secondary}`);
    } catch {
      setStatus("Couldn't load that place. Pick another or drop the pin manually.");
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setStatus("Your browser can't share location. Search by address instead.");
      return;
    }
    setGeoBusy(true);
    setStatus(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const addr = await reverse(latitude, longitude);
        placePin(latitude, longitude, addr);
        setGeoBusy(false);
        setStatus("Got it — drag the pin onto your exact rooftop.");
      },
      () => {
        setGeoBusy(false);
        setStatus("Location permission denied. Search by address or drop the pin.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function go() {
    const params = new URLSearchParams();
    if (selected) {
      params.set("lat", String(selected.lat));
      params.set("lng", String(selected.lng));
      params.set("address", selected.formattedAddress || query);
    } else if (query.trim().length >= 3) {
      params.set("address", query.trim()); // fall back to server geocoding
    } else {
      setStatus("Enter your address or use your location first.");
      return;
    }
    if (units) params.set("units", units);
    else if (bill) params.set("bill", bill);
    router.push(`/report?${params.toString()}`);
  }

  return (
    <div className="glass glow rounded-2xl p-4 text-left">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(null);
            }}
            onFocus={() => suggestions.length && setOpen(true)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), go())}
            placeholder="Enter your home address"
            className="w-full bg-transparent px-4 py-3 outline-none placeholder:text-muted/70"
            autoComplete="off"
          />
          {open && suggestions.length > 0 && (
            <ul className="absolute z-20 mt-2 w-full glass rounded-xl overflow-hidden border border-white/10">
              {suggestions.map((s) => (
                <li key={s.placeId}>
                  <button
                    type="button"
                    onClick={() => chooseSuggestion(s)}
                    className="w-full text-left px-4 py-2.5 hover:bg-white/10 transition-colors"
                  >
                    <span className="block text-sm">{s.primary}</span>
                    <span className="block text-xs text-muted">{s.secondary}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={geoBusy}
          className="glass rounded-xl px-4 py-3 text-sm whitespace-nowrap hover:bg-white/10 disabled:opacity-60"
          title="Use my current location"
        >
          {geoBusy ? "Locating…" : "📍 Use my location"}
        </button>
      </div>

      {/* Interactive satellite map for fine-tuning the exact roof */}
      {BROWSER_KEY ? (
        <div className="mt-3">
          <div
            ref={mapDivRef}
            className={`w-full rounded-xl overflow-hidden bg-space-2 transition-all ${
              selected ? "h-64" : "h-0"
            }`}
          />
          {selected && (
            <p className="mt-2 text-xs text-muted">
              Not exactly on your roof? Drag the pin or tap the map to adjust.
            </p>
          )}
        </div>
      ) : null}

      <div className="mt-3 flex flex-col sm:flex-row gap-2">
        <input
          value={units ? `${units} units/mo` : bill}
          onChange={(e) => {
            setUnits("");
            setBill(e.target.value.replace(/[^0-9]/g, ""));
          }}
          placeholder="Avg monthly bill ₹ (optional)"
          inputMode="numeric"
          className="flex-1 glass rounded-xl px-4 py-3 outline-none placeholder:text-muted/70"
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          onChange={onBillFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={ocrBusy}
          className="glass rounded-xl px-4 py-3 text-sm whitespace-nowrap hover:bg-white/10 disabled:opacity-60"
          title="Upload your electricity bill to auto-fill usage"
        >
          {ocrBusy ? "Reading…" : "📄 Scan bill"}
        </button>
        <button
          type="button"
          onClick={go}
          className="solar-bg text-space font-semibold rounded-xl px-6 py-3 transition-transform hover:scale-[1.02] active:scale-95"
        >
          See my solar →
        </button>
      </div>

      {status && <p className="mt-3 text-sm text-aurora">{status}</p>}
    </div>
  );
}
