# The-Space-Index
**Live Dashboard:** [View Live Site](https://yepifantsev.github.io/The-Space-Index/)

A static, database-free space & atmospheric telemetry dashboard built with Node.js, Vue 3, TypeScript, and Vite. Scheduled GitHub Actions workflows fetch and validate data from 12+ space and weather APIs, publishing it as static JSON—**visitors never trigger cross-origin requests or external API calls**.

### Architecture & Engineering Highlights
* **No Browser-Side API Requests:** API fetching and payload validation run in the Node.js fetch scripts; scheduled workflows retain last-known-good data when a source fails.
* **TypeScript Data Contracts:** The frontend, shared formatters, and fetchers use TypeScript; `vue-tsc` checks the contracts, while `noUncheckedIndexedAccess` and `noUnusedLocals` catch unsafe lookups and unused locals. Fetchers validate unknown API responses with type guards.
* **Automated CI/CD & Test Gates:** Reusable GitHub Actions workflows enforce automated `vue-tsc` type-checking, **Vitest** suites, and concurrency controls before deploying to GitHub Pages.
* **AI-Assisted Workflow Governance:** Developed using AI coding assistants constrained by strict architectural rules, environment separation (Node vs. browser formatters), and automated verification gates.

### Site Sections and Sources
| Section            | Source                                                        | File                       |
| ------------------ | ------------------------------------------------------------- | -------------------------- |
| Space weather      | [NOAA SWPC](https://www.swpc.noaa.gov/) planetary K-index     | `data/space-weather.json`  |
| Rocket launches    | [The Space Devs – Launch Library 2](https://thespacedevs.com/) | `data/launches.json`       |
| Night sky forecast | [Open-Meteo](https://open-meteo.com/) cloud cover             | `data/night-forecast.json` |
| Atmospheric Transparency | [7Timer!](https://www.7timer.info/) transparency · [Open-Meteo / CAMS](https://open-meteo.com/en/docs/air-quality-api) aerosols | `data/transparency.json` |
| Dew point spread | [Open-Meteo](https://open-meteo.com/) temperature and dew point | `data/dew-point.json` |
| Wind | [Open-Meteo](https://open-meteo.com/) wind speed | `data/wind.json` |
| Moon live | [Open-Meteo](https://open-meteo.com/) rise/set times · [Astronomy Engine](https://github.com/cosinekitty/astronomy) altitude, phase, illumination, and lunar sky calculations | `data/moon-live.json` |
| Jupiter | [IMCCE JGRS](https://ssp.imcce.fr/webservices/vo-tools/jgrs/) Great Red Spot ephemeris · [Astronomy Engine](https://github.com/cosinekitty/astronomy) Galilean moon positions | `data/jupiter.json` |
| Saturn | [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) Saturnian moons · [Astronomy Engine](https://github.com/cosinekitty/astronomy) Saturn geometry | `data/saturn.json` |
| Visible planets | [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) location-based planet ephemerides | `data/visible-planets.json` |
| Meteor showers & comets | [MeteorShowerCal](https://meteorshowercal.com/api/docs/) ZHR · [COBS](https://www.cobs.si/) comet magnitudes | `data/celestial-events.json` |
| NEO close approaches | [NASA/JPL CNEOS](https://cneos.jpl.nasa.gov/ca/) close-approach data · [NASA/JPL Sentry](https://ssd-api.jpl.nasa.gov/sentry.api) impact-watch data | `data/neo.json` |
| Satellite tracking | [CelesTrak](https://celestrak.org/) brightest-satellite TLE elements | `data/satellites.json` |
| Space news         | [Spaceflight News API](https://spaceflightnewsapi.net/)       | `data/news.json`           |

## How it works

    scripts/fetchers/*.fetcher.ts
        --(npm run fetch)--> data/*.json (formatted panel data)
                           \-> data/raw/*.json (raw payloads for split sources)
    data/*.json + selected data/raw/*.json --(npm run build)--> dist/ --> GitHub Pages

The fetch step validates API responses, formats panel data, and preserves raw payloads for split sources. The build bundles the generated JSON with the frontend for GitHub Pages. Key components include:

* **Fetchers & Data Generation**: `scripts/fetchers/*.fetcher.ts` modules (registered in `scripts/fetchers/index.ts`) validate API payloads and generate `data/*.json` via `scripts/fetch-data.ts`. Sources with separate raw and formatted stages also write unmodified payloads to `data/raw/`; failures preserve the previous generated data.
* **Formatters & Utils**: Browser-safe TypeScript in `src/formatters/*.formatter.ts` defines payload and view-model contracts and formats data. These formatters are shared with the fetch scripts; the Transparency and Upper-Air Wind raw datasets are also formatted in the browser so formatting changes can hot-reload without another API fetch. `src/utils/` provides chart renderers and shared helpers.
* **Frontend & Output**: Vue panels import the generated, git-ignored `data/*.json` files. The frontend also loads only the raw datasets needed by split-source panels.


### Atmospheric Transparency

The 7Timer! transparency codes 1–8 map to base extinction values
`[0.25, 0.35, 0.45, 0.55, 0.65, 0.775, 0.925, 1.1]` in mag / air mass.
Base extinction is interpolated hourly and matched to Open-Meteo timestamps in UTC,
using the same configured location for both sources. Adjusted extinction is
`baseExtinction + Math.max(0, (aerosol_optical_depth - 0.12) * 1.086)`.
Missing AOD leaves the base estimate unchanged; dust and PM2.5 are contextual only.
Each chart column's hover tooltip shows adjusted extinction and AOD to two decimal
places, and dust and Smoke/PM2.5 rounded to whole μg/m³. Missing readings are marked “No data”.
Astronomical Seeing continues to use only 7Timer! seeing data.

### Chart tooltips

All charts share a styled HTML tooltip that appears immediately on hover,
keyboard focus, or a mobile tap. Its first row shows the data point's date and
hour in the chart's Eastern Time format,
separated from the readings by a subtle divider.
Speed charts show their calculated mph values; dew point spread shows the
temperature difference in °F (without adding 32). These values and seeing in
arcseconds are displayed to two decimal places. Space Weather shows unrounded Kp.
Cloud Cover shows High, Mid, and Low percentages together, identically on all
three cells for an hour. Missing readings show “No data”.
Move off the bar, tap elsewhere, or press Escape to dismiss it. It stays within
the viewport and closes on scrolling, resizing, or chart navigation.
Native SVG chart titles are not used; charts retain accessible labels.

## Local development (Docker)

```sh
docker compose up --build                 # dev server on http://localhost:5173
docker compose run --rm web npm run fetch # pull fresh data (dev server hot-reloads)
docker compose run --rm web npm test
```

## Local development (without Docker)

Requires Node.js 22.12+ (see `.nvmrc`).

```sh
npm install
npm run fetch          # pull all sources (or e.g. `npm run fetch -- news launches`)
npm run dev            # http://localhost:5173
npm run typecheck      # run vue-tsc strict type checks
npm run build          # static site in dist/
npm run preview        # serve dist/ locally
npm test
```

### Configuration

The night sky forecast location is set with environment variables (defaults to Greenwich, UK).
For local fetches, put these in `.env`; `npm run fetch` loads that file automatically.
Variables already set in the shell or CI take precedence.

| Variable             | Example         |
| -------------------- | --------------- |
| `SITE_LAT`           | `51.4769`       |
| `SITE_LON`           | `-0.0005`       |
| `SITE_LOCATION_NAME` | `Greenwich, UK` |
| `SITE_TIME_ZONE` | `America/New_York` |

`BASE_PATH` sets the URL base for the build (set automatically in CI for GitHub Pages).
GitHub Pages builds read `SITE_LOCATION_NAME` and `SITE_TIME_ZONE` from repository Variables,
with the same fallback behavior used by local builds.

## Deployment (GitHub Pages)

GitHub Actions uses `.github/workflows/reusable-deploy.yml` to restore cached data, fetch
selected sources, test and build the site, and deploy `dist/` to GitHub Pages.

Separate externally scheduled workflows keep each source group on an appropriate refresh
cadence through cron-job.org:

| Workflow | cron-job.org schedule (UTC) | Sources |
| --- | --- | --- |
| `hourly.yml` | `17 * * * *` - every hour | Night forecast, dew point spread, wind |
| `three-hour.yml` | `18 */3 * * *` - every 3 hours | Space weather, Atmospheric Transparency |
| `six-hour.yml` | `19 */6 * * *` - every 6 hours | Launches, satellites, news |
| `twelve-hour.yml` | `20 */12 * * *` - every 12 hours | Moon, meteor showers/comets |
| `daily.yml` | `21 17 * * *` - every day | Jupiter, Saturn, visible planets, NEO close approaches |
| `deploy-on-push.yml` | Pushes to `main` or manual dispatch | All sources |

The cron jobs POST to each workflow's GitHub Actions `workflow_dispatch` endpoint using
the fine-grained PAT. Restrict the PAT to this repository with **Actions: Read and write**
and store it only in cron-job.org's protected job settings. The PAT expires on **November 25,
2027**; renew it before that date and update the cron-job.org jobs.

The shared Pages deployment concurrency group cancels an older queued or running deployment
when a newer refresh starts, preventing overlapping runs.

Each workflow restores the last-known-good JSON cache before fetching. Failing sources keep
their previous values, while source failures do not prevent the rest of the site from building.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
Set `SITE_LAT`, `SITE_LON`, `SITE_LOCATION_NAME`, and `SITE_TIME_ZONE` under
**Settings → Secrets and variables → Actions → Variables**.
