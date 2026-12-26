# Epic: Arbitrary US Location Support (Hybrid Edge & Client Ephemeris)

## Objective
Expand **The-Space-Index** from a single statically configured location (`SITE_LAT` / `SITE_LON`) to support arbitrary US locations while preserving:
- **Zero-latency initial load** (bundled default location JSONs render immediately on page load).
- **Zero CORS errors or broken panels** (last-known-good static fallbacks + edge `stale-if-error` caching).
- **$0 infrastructure cost** (staying strictly within GitHub Pages and Cloudflare Workers free tiers).

---

## Architectural Viability Audit (Option 1: Hybrid Edge + Client Math)

| Constraint | Target / Limit | Viability Assessment |
| :--- | :--- | :--- |
| **Cloudflare Free Tier** | 100,000 requests/day; 10ms CPU/request | **Viable.** Batching weather endpoints into `/hourly` and `/three-hour` uses ~2 requests per location change. Spatial grid caching absorbs repeat regional traffic at the CDN edge with 0ms Worker CPU time. |
| **General US Coverage** | ~41,000 US ZIP codes / continental grid | **Viable.** Snapping coordinates to `0.1°` (~6.9 mi lat × ~5.5 mi lon) collapses the entire continental US into ~80,000 cells, matching Open-Meteo's native ~11 km model resolution without losing forecast accuracy. |
| **CORS & Upstream Reliability** | Open-Meteo, 7Timer!, JPL Horizons | **Viable.** The Worker injects `Access-Control-Allow-Origin` headers for GitHub Pages and applies `stale-while-revalidate` + `stale-if-error` so upstream 7Timer! outages never break the UI. |
| **Zero-Downtime Fallback** | Site must never crash if Worker is unreachable | **Viable.** Bundled `data/*.json` files serve as the initial state for the default location and as the fallback if edge fetches fail. |

---

## System Partitioning Strategy

### 1. Static Global Pipeline (Unchanged in GitHub Actions)
These datasets are location-independent (or already ship raw global orbital elements) and remain in `.github/workflows/*.yml`:
- `space-weather.json` (NOAA SWPC)
- `launches.json` (Launch Library 2)
- `news.json` (Spaceflight News API)
- `neo.json` (NASA/JPL CNEOS & Sentry)
- `celestial-events.json` (MeteorShowerCal & COBS)
- `data/raw/satellites.json` (CelesTrak global TLE elements)

### 2. Client-Side Ephemeris & Live Calculations (Zero Backend)
Your codebase already contains browser-safe `astronomy-engine` formatters and live composables (`src/composables/use-live-planet-alt-az.ts`, `src/formatters/eclipses.formatter.ts`, `src/formatters/planet-observations.formatter.ts`). Instead of querying NASA/JPL Horizons per user:
- **`moon-live` & `eclipses`:** Compute rise/set, illumination, altitude/azimuth, and local eclipse contacts directly in the browser using `astronomy-engine` and the active user coordinates.
- **`jupiter` & `saturn`:** Keep global ephemeris/GRS constants static, while `use-live-planet-alt-az.ts` computes observer altitude/azimuth from the active coordinates.
- **`visible-planets`:** Replace JPL Horizons observer calls with `astronomy-engine` (`Astronomy.Equator` + `Astronomy.Horizon`) in `visible-planets.formatter.ts` so planet visibility updates instantaneously when coordinates change.
- **`satellites`:** Load the static `data/raw/satellites.json` TLE catalog and compute overhead passes in the browser via `satellite.js` for the user's coordinates.

### 3. Cloudflare Edge Proxy with Spatial Grid Caching (`worker/`)
Route location-dependent meteorological payloads through a single Cloudflare Worker deployed on a free `*.workers.dev` subdomain with native Workers Cache enabled:
- **`GET /api/hourly?lat=30.1&lon=-81.6`**: Fetches Open-Meteo once and returns raw/formatted payloads for `night-forecast`, `dew-point`, `wind`, and `upper-air-wind` (cutting upstream API calls by 4x).
- **`GET /api/three-hour?lat=30.1&lon=-81.6`**: Fetches 7Timer! + Open-Meteo CAMS aerosols for `transparency`.

---

## Cloudflare Worker Blueprint (`*.workers.dev` Native Cache)

### `worker/wrangler.jsonc`
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "the-space-index-edge",
  "main": "src/index.ts",
  "compatibility_date": "2026-12-01",
  "workers_dev": true,
  "cache": {
    "enabled": true
  },
  "vars": {
    "ALLOWED_ORIGIN": "https://github.io"
  }
}
```

### `worker/src/index.ts`
```typescript
export interface Env {
  ALLOWED_ORIGIN: string;
}

function snapCoord(raw: string | null, min: number, max: number): string | null {
  if (!raw) return null;
  const num = Number.parseFloat(raw);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return (Math.round(num * 10) / 10).toFixed(1);
}

function buildCorsHeaders(origin: string | null, allowedOrigin: string): Record<string, string> {
  const isLocal = origin !== null && /^http:\/\/localhost:\d+$/.test(origin);
  return {
    'Access-Control-Allow-Origin': isLocal ? origin : allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const corsHeaders = buildCorsHeaders(request.headers.get('Origin'), env.ALLOWED_ORIGIN);

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== 'GET') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Snap to 0.1-degree grid (~6-7 mile radius) for canonical edge cache keys
    const lat = snapCoord(url.searchParams.get('lat'), -90, 90);
    const lon = snapCoord(url.searchParams.get('lon'), -180, 180);

    if (!lat || !lon) {
      return new Response(JSON.stringify({ error: 'Invalid lat/lon coordinates' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    try {
      let payload: unknown;
      let maxAge = 3600;

      if (url.pathname === '/api/hourly') {
        // Import and reuse pure fetchers/builders from scripts/lib/open-meteo.ts
        payload = await fetchHourlyBundle(Number(lat), Number(lon));
        maxAge = 3600; // 1 hour
      } else if (url.pathname === '/api/three-hour') {
        payload = await fetchTransparencyBundle(Number(lat), Number(lon));
        maxAge = 10800; // 3 hours
      } else {
        return new Response(JSON.stringify({ error: 'Unknown endpoint' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          // Native workers.dev edge caching + resilient stale fallback
          'Cache-Control': `public, max-age=${maxAge}, stale-while-revalidate=1800, stale-if-error=86400`,
          'X-Grid-Cell': `${lat},${lon}`,
        },
      });
    } catch {
      return new Response(JSON.stringify({ error: 'Upstream telemetry unavailable' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  },
};
```

---

## Implementation Checklist

### Phase 0: Architecture & Discovery
- [x] Audit repository structure (`AGENTS.md`, `README.md`, `scripts/`, `src/`) for Node vs. Browser boundaries.
- [x] Validate Cloudflare Workers free-tier limits, `0.1°` spatial grid resolution, and native `*.workers.dev` cache support.
- [ ] Inspect `scripts/lib/open-meteo.ts`, `scripts/lib/location.ts`, `src/composables/use-live-planet-alt-az.ts`, and `src/main.ts` to finalize shared interfaces.

### Phase 1: Reactive Location Store & US Geocoding Lookup
- [ ] Create `src/composables/use-observer-location.ts` managing reactive `{ lat, lon, label, timeZone, isDefault }` persisted in `localStorage` and URL query params (`?zip=` or `?lat=&lon=`).
- [ ] Add a compact static US ZIP/City coordinate lookup dataset (or centroid index) in `src/constants/` so users can search by US ZIP code or city without an external geocoding API.
- [ ] Ensure the frontend always snaps `lat` and `lon` with `(Math.round(n * 10) / 10).toFixed(1)` before making edge requests so all requests hit canonical URLs.

### Phase 2: Client-Side Ephemeris Migration (Remove JPL Horizons Dependency)
- [ ] Refactor `src/formatters/visible-planets.formatter.ts` to compute rise/set, transit, magnitude, and constellation locally via `astronomy-engine` instead of parsing JPL Horizons text tables.
- [ ] Update `src/formatters/moon-live.formatter.ts` and `src/formatters/eclipses.formatter.ts` to accept dynamic `{ lat, lon, timeZone }` inputs when the user changes location.
- [ ] Update `src/formatters/satellites.formatter.ts` to calculate passes in the browser from the static `data/raw/satellites.json` TLE payload using `satellite.js`.
- [ ] Verify `src/composables/use-live-planet-alt-az.ts` reactively recalculates Jupiter, Saturn, and Moon live gauges whenever observer coordinates change.

### Phase 3: Cloudflare Edge Worker (`worker/`)
- [ ] Scaffold `worker/wrangler.jsonc` and `worker/src/index.ts` (excluded from root `vue-tsc` or configured with a dedicated `worker/tsconfig.json`).
- [ ] Extract pure Open-Meteo and 7Timer! request builders into browser/edge-safe modules so `worker/src/index.ts` and `scripts/fetchers/*.fetcher.ts` share the exact same upstream URL builders and type guards.
- [ ] Add unit tests in `tests/worker.test.ts` verifying coordinate snapping, CORS headers, and `Cache-Control` directives.
- [ ] Deploy to `*.workers.dev` and verify `CF-Cache-Status: HIT` on repeat requests within the same `0.1°` grid cell.

### Phase 4: Frontend Hybrid Hydration & Fallbacks
- [] Update `src/main.ts` to render bundled `data/*.json` immediately on boot, then hydrate weather panels from the Worker if a non-default location is active.
- [] Implement graceful fallback: if the Worker fails or times out, retain current panel data and display a non-blocking status badge rather than crashing the dashboard.
- [] Run and pass `npm run typecheck`, `npm test`, and `npm run build`.
