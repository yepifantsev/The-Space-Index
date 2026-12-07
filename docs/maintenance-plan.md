# Code Maintenance Flight Plan

## Goal
Consolidate duplicated code, enforce strict TypeScript hygiene, and keep the frontend (`src/`) and data-fetching scripts (`scripts/`) modular without altering visual output or breaking existing behavior.

## Architectural Rules for Deduplication
- **Reactive / lifecycle logic** (`ref`, `computed`, `watch`, `onMounted`) -> `src/composables/use*.ts`
- **Pure functions / formatting / math** (no Vue imports) -> `src/utils/*.ts` or `src/formatters/*.ts`
- **Repeated template markup and styles** -> reusable `.vue` components with props/slots, or shared classes and CSS variables in `src/style.css`
- **Shared constants** -> a browser-safe shared module in `src/constants/` or another location that can be imported safely by every consumer
- **Data contracts** -> define shared types at the narrowest common layer; keep formatters browser-safe and do not import frontend modules into fetchers
- Prefer removing genuine duplication over introducing abstractions for code that only looks similar.

## Checklist

### 1. Component and CSS Deduplication
- [x] Compare `JupiterPanel.vue` and `SaturnPanel.vue` SVG rendering, planet-shape calculations, and observation metric markup; retain distinct SVGs for their different planet geometry
- [x] Consolidate their identical scoped presentation CSS into `src/style.css` and remove unused scoped selectors
- [ ] Extract the duplicated base observation metric grid into a reusable component; keep planet-specific SVGs and Great Red Spot/ring metrics distinct
- [x] Compare `DewPointPanel.vue`, `WindPanel.vue`, `JetStreamSpeedPanel.vue`, `VectorWindShearPanel.vue`, `TransparencyPanel.vue`, and `AstronomicalSeeingPanel.vue` with `MetricPanel.vue` and `src/utils/metric-chart.ts`
- [x] Audit metric/weather panel styles; confirm shared card/chart presentation is centralized and no duplicated scoped CSS remains
- [x] Route repeated metric charts, axes, tooltip behavior, and metric-grid presentation through existing shared implementations where appropriate
- [x] Consolidate metric value/color selection and shared gradient definitions so chart bars and current-hour outlines use the same logic
- [x] Compare `NewsPanel.vue`, `LaunchesPanel.vue`, `CelestialEventsPanel.vue`, `NeoPanel.vue`, and `SatellitesPanel.vue`; consolidate genuinely shared list spacing, badges, timestamps, and link styles into `PanelCard.vue` or shared CSS
- [x] Audit list/feed panel styles; confirm shared list presentation is centralized and no duplicated scoped CSS remains
- [x] Reuse a shared empty-state component for identical missing-data messages across list/feed panels
- [x] Reuse a safe external-link component for News, NEO, and attribution links, preserving each panel's fallback behavior
- [ ] Check other panel families for repeated Vue state or lifecycle logic and extract it to composables only when it depends on Vue reactivity or lifecycle
- [ ] Verify the refactor preserves panel-specific behavior and visual output

### 2. Formatter Helpers and Constants
- [x] Audit `src/formatters/*.formatter.ts` for repeated date/time formatting, rounding, null fallbacks, and sorting
- [x] Consolidate duplicated pure helpers into an appropriate browser-safe utility; reuse existing helpers before adding new ones
- [x] Check observer coordinates, astronomical constants, unit labels, and thresholds for cross-file duplication
- [x] Centralize genuinely shared constants in a module that is safe for all consumers, including scripts when applicable
- [x] Unify overlapping payload and view-model interfaces where they represent the same contract; keep distinct API shapes explicit

### 3. Fetcher Shared Logic
- [x] Audit `scripts/fetchers/*.fetcher.ts` for repeated API parameter construction, error/fallback payloads, and timestamp generation
- [x] Reuse or extract shared fetcher logic into `scripts/lib/http.ts`, `scripts/lib/time.ts`, or another suitable scripts-only helper
- [x] Keep fetchers responsible for retrieving raw, unmodified payloads; do not move UI copy or formatting into the fetch layer
- [x] Preserve fetcher-specific API behavior and error reporting

### 4. TypeScript Strictness and Static Analysis
- [x] Compare contracts in `scripts/lib/fetcher.types.ts`, `src/formatters/`, and panel props; consolidate only genuinely duplicated types at a layer compatible with all consumers
- [x] Search `src/` and `scripts/` for `any`, `@ts-ignore`, and `as` assertions; replace unsafe raw-payload assertions with explicit types, guards, or narrowing
- [x] Enable `noUncheckedIndexedAccess` and `noUnusedLocals` in `tsconfig.json`, then resolve the resulting errors without weakening type safety
- [ ] Add ESLint in a later review, then configure rules for Vue component consistency, unused variables, and import order
- [ ] Run `npx knip` and share findings for review before removing or documenting unused files, exports, or dependencies
- [ ] Run `npm outdated` and `npm audit`; share findings for review before applying upgrades or documenting deferrals

### 5. Tests, Build, and Completion
- [ ] Extract duplicated test fixtures or mocks into shared test helpers only where this reduces real duplication
- [x] After each completed refactor phase, run `npm run typecheck` and `npm test`; run `npm run build` as well before marking that phase complete
- [x] Inspect production bundle chunks for accidental bloat after relevant frontend changes
- [ ] Confirm intended behavior and visual output are preserved, and record any accepted deviations or deferred findings
