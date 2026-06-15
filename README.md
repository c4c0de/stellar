# Stellar ☀️ — instant rooftop solar reports (India)

Type any home address → real satellite data → accurate panel layout + AI render →
KSEB bill savings, cost after **PM Surya Ghar** subsidy, and payback. Phase 1.

## Setup

```bash
cp .env.example .env.local   # fill in keys (see below)
npm run dev                  # http://localhost:3000
```

## API keys you need

| Key | Used for | Get it | Free tier |
|-----|----------|--------|-----------|
| `GOOGLE_MAPS_API_KEY` | Geocoding, Static Maps, Solar API (server) | [Google Cloud Console](https://console.cloud.google.com/) → enable **Geocoding API**, **Maps Static API**, **Solar API** | Solar Building Insights **10,000 calls/mo free** |
| `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` | Interactive map + Places Autocomplete (browser) | Same console → enable **Maps JavaScript API**, **Places API**; restrict by HTTP referrer | $200/mo Maps credit |
| `GEMINI_API_KEY` | AI photorealistic render | [Google AI Studio](https://aistudio.google.com/apikey) | Free tier in AI Studio |
| `NREL_API_KEY` | PVWatts production fallback | [NREL signup](https://developer.nrel.gov/signup/) | Unlimited free (`DEMO_KEY` for testing) |

NASA POWER and OpenStreetMap Nominatim need **no key** (used as fallbacks).

> **India coverage:** the Solar API uses the experimental **Expanded Coverage**
> program (`experiments=EXPANDED_COVERAGE`, `requiredQuality=BASE`) so Indian
> rooftops resolve. Where Google has no data, the app falls back to PVWatts +
> NASA POWER automatically. Request Expanded Coverage access on your Google
> Cloud project if calls 404.

## How it works

```
address ─▶ /api/analyze
            ├─ geocode (Google → Nominatim fallback)
            ├─ Google Solar buildingInsights ──┐ (or PVWatts/NASA fallback)
            ├─ sizing → savings (KSEB) → cost (PM Surya Ghar)
            └─ panel overlay geometry
report ─▶ /api/satellite  (key-safe image proxy)
       ─▶ /api/render      (Gemini beauty shot, lazy)
       ─▶ /api/lead        (capture email/phone)
```

- **Real APIs, no mock data.** Missing keys return clear 503s.
- India financial model lives in `src/lib/config/india.ts` — update KSEB slabs
  and subsidy rules there from the latest KSERC tariff order.

## Cost control (target < ₹20,000/mo)

Building Insights stays inside the 10k free tier; Data Layers (1k free, pricey)
is avoided in favour of Static Maps imagery; Gemini renders are lazy (only on the
AI tab). Cache satellite images (already `max-age=86400`).

## Production TODO (carried into Phase 2)

- Swap the `.data/leads.jsonl` lead store in `src/app/api/lead/route.ts` for
  Supabase/Postgres + Resend email.
- Add Google Places Autocomplete to the address box.
- Hermes agent layer for conversational Q&A on a report.
