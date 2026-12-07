# Code Maintenance Flight Plan

## Goal
Consolidate duplicated code, enforce strict TypeScript hygiene, and keep frontend (`src/`) and data-fetching scripts (`scripts/`) modular without altering visual output or breaking existing tests.

## Architectural Rules for Deduplication
- **Reactive / Lifecycle Logic** (`ref`, `computed`, `watch`, `onMounted`) -> `src/composables/use*.ts`
- **Pure Functions / Formatting / Math** (no Vue imports) -> `src/utils/*.ts` or `src/formatters/*.ts`
- **Repeated Template Markup + `<style>`** -> Reusable `.vue` components with props/slots
- **Shared Magic Numbers / Thresholds / Labels** -> `src/constants/*.ts`

## Checklist

### 1. Deduplication & Architecture
- [ ] Extract repeated stateful Vue logic into `src/composables/`
- [ ] Move repeated pure calculations and formatting into `src/utils/` or `src/formatters/`
- [ ] Consolidate repeated `<style scoped>` blocks (grids, metric rows, cards) into global utility classes or CSS variables in root CSS
- [ ] Centralize duplicated constants and unify overlapping TypeScript interfaces

### 2. Dead Code & Dependency Hygiene
- [ ] Run `npx knip` to find unused files, unreferenced exports, and orphaned dependencies across `src/` and `scripts/`
- [ ] Run `npm outdated` and `npm audit` to check for stale or vulnerable packages

### 3. TypeScript & Linting Strictness
- [ ] Audit and eliminate `any`, `@ts-ignore`, and unnecessary `as` assertions
- [ ] Evaluate enabling `noUncheckedIndexedAccess` and `noUnusedLocals` in `tsconfig.json`
- [ ] Verify ESLint rules cover Vue component consistency, unused variables, and import order

### 4. Build & Test Verification
- [ ] Run `npm run typecheck`, `npm test`, and `npm run build` after each refactor step
- [ ] Inspect production bundle chunks for accidental bloat
- [ ] Extract duplicated test fixtures/mocks into shared test helpers
