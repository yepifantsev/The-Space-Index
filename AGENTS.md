# Project Architecture & AI Agent Guide

## Core Pattern: Separated Data Pipeline
Every dashboard panel follows a strict 3-layer separation to enable instant Vite HMR without re-fetching external APIs:

1. **Fetch Layer (`scripts/fetchers/*.fetcher.ts`)**
   - **Environment:** Node.js only (`npm run fetch`).
   - **Responsibility:** Calls external APIs and writes raw, unmodified payloads to `data/raw/<name>.json`.
   - **Rules:** Do NOT put UI text, labels, or formatting logic here. Never import these files into `src/`.

2. **Transform & Text Layer (`src/formatters/*.formatter.ts`)**
   - **Environment:** Browser-safe TypeScript (Vite HMR tracked, shared with Node fetchers via native ESM `.ts` imports).
   - **Responsibility:** Defines raw payload and formatted view-model types, applies business logic, calculations, and UI copy/labels.
   - **Rules:** Must be pure browser-safe TypeScript (no `fs`, `path`, `process.env`, or Node built-ins) so Vite can hot-reload changes immediately.

3. **Presentation & Chart Layer (`src/components/panels/*Panel.vue` & `src/utils/`)**
   - **Environment:** Vue 3 / Strict TypeScript / Browser.
   - **Responsibility:** Imports typed view-models from `src/formatters/` and renders the UI.
   - **Registration:** Import and register each panel in the `vuePanels` map in `src/components/panels/index.ts` (consumed by `src/main.ts`).
   - **Shared utilities & chart modules (`src/utils/`):**
     - `src/utils/panel-helpers.ts`: Reusable display formatting, SVG element helpers, and tooltip event binders.
     - `src/utils/night-forecast-chart.ts`: SVG chart renderer for Cloud Cover.
     - `src/utils/metric-chart.ts`: SVG chart renderer for transparency, seeing, dew point, and wind metrics.

## TypeScript Standards (`strict: true`, `allowJs: false`)
- **No `any` shortcuts:** Do not use `any` or `@ts-ignore` to silence compiler errors. Export explicit interfaces/types from the relevant `src/formatters/*.formatter.ts` or `src/utils/*.ts` module, or use `unknown` with proper type narrowing.
- **Vue 3 Components:** Use `<script setup lang="ts">` with type-based `defineProps<{ ... }>()` and `defineEmits<{ ... }>()`. Reuse `PanelSource<T>` from `src/components/panels/MetricPanel.vue` for panel props.
- **Imports:**
  - Inside `src/` (Vite/Vue): Use extensionless relative imports (e.g., `'../../utils/panel-helpers'`).
  - Inside `scripts/` (Node ESM): **Always include the explicit `.ts` extension** when importing from `src/formatters/*.formatter.ts` so native Node ESM resolution succeeds during `npm run fetch` and `npm test`.

## Active Maintenance Plan
- Before refactoring, deduplicating, or extracting shared code, read `docs/maintenance-plan.md` and follow its architectural rules (composables vs. pure utilities vs. shared components).
- Mark completed checklist items (`- [x]`) in `docs/maintenance-plan.md` as each step passes `npm run typecheck`, `npm test`, and `npm run build`.

## Verification & Quality Gates
Before finishing any task or committing changes, run and pass:
1. `npm run typecheck` (`vue-tsc --noEmit`)
2. `npm test`
3. `npm run build` (when modifying build config, imports, or asset paths)

## Checklist: Adding or Updating a Panel
- Changing API endpoints or auth? -> Edit `scripts/fetchers/<name>.fetcher.ts` and run `npm run fetch`.
- Changing labels, copy, thresholds, or data formatting? -> Edit `src/formatters/<name>.formatter.ts`.
- Changing chart rendering or shared formatting helpers? -> Edit `src/utils/<module>.ts`.
- Changing layout, styling, or component markup? -> Edit `src/components/panels/<Name>Panel.vue` (and register new panels in `src/components/panels/index.ts`).

## Active Epic: Arbitrary US Location (`docs/arbitrary-us-location-epic.md`)
- When implementing location-switching features, read `docs/arbitrary-us-location-epic.md` first.
- Keep global datasets static in GitHub Actions, run astronomical/satellite math client-side via `astronomy-engine` and `satellite.js`, and route only snapped (`0.1°`) weather/transparency requests through the Cloudflare Worker.
- Mark completed checklist items (`- [x]`) in `docs/arbitrary-us-location-epic.md` after passing `npm run typecheck`, `npm test`, and `npm run build`.
