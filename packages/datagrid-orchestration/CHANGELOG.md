# @affino/datagrid-orchestration

## 0.8.5

### Fixed

- Add Node.js ESM extensions to emitted declaration imports for `NodeNext` consumers.

## 0.8.3

### Added

- Added left-edge resize direction support to the shared header resize lifecycle.

## 0.8.2

### Fixed

- Preserved numeric row IDs in context-menu routing and corrected group metadata and batched cell-refresh behavior.

### Validation

- Orchestration type-check, unit tests, contract tests, and public build passed.

## 0.8.1

### Fixed

- Disposed runtime-owned row and column models with the orchestration runtime, releasing their subscriptions and resources.

## 0.8.0

### Added

- Added a row-selection drag-session controller with exclusive interaction ownership, projection-aware previews, conflict cancellation, and one commit on completion.
- Added row-selection support to pointer auto-scroll routing.

## 0.7.2

### Changed

- Aligned the orchestration package revision with the grouped-grid rendering release; no orchestration API changes.

## 0.7.1

### Fixed

- Group-boundary resize now starts from the current width of the group's final visible leaf column, preventing a horizontal jump on the first pointer movement.

### Validation

- Header resize orchestration contract tests passed.

## 0.7.0

### Changed

- Updated the exact `@affino/datagrid-core` dependency to 0.9.0 so consumers of the orchestration runtime receive the matching core API without package-manager overrides.

### Validation

- Orchestration type checks, build, unit tests, and contract tests passed.

## 0.6.0

### Minor Changes

- Exposed the completed DataGrid row mutation contract, including row-ID lookup,
  deletion, formula/computed-field lifecycle, mutation batching, and atomic
  state import options through the orchestration runtime.

### Validation

- Orchestration typecheck and runtime contract tests passed.

## 0.5.0

### Minor Changes

- ## Summary

  Released the performance-focused DataGrid runtime stabilization work alongside the shared interaction/orchestration refinements used by the Vue packages.

  ## User impact

  Hosts built on orchestration primitives get more predictable high-churn grid behavior without changing public interaction APIs.

  ## Migration
  - No migration required.

  ## Validation
  - datasource churn, tree workload, benchmark report, and perf-contract gates passed

### Patch Changes

- ## Summary

  Refined pointer gesture policy so Ctrl/Cmd can drive additive selection while range-move stays on `Alt`, and forwarded additive intent through the shared cell pointer-down router. The unreleased context-menu contracts now also expose a dedicated values-only paste action for downstream `Paste special` flows.

  ## User impact

  Hosts building spreadsheet-like interactions on top of orchestration primitives now get the expected Ctrl/Cmd multi-select behavior without accidental range-move activation. Pointer-down routing preserves additive intent early enough for downstream selection controllers to keep multiple committed ranges, and context-menu routers can distinguish ordinary paste from values-only paste without inventing extra ad-hoc action channels.

  ## Migration
  - No migration required.
  - If local gesture docs or wrappers described Ctrl/Meta as range-move modifiers, update them to `Alt`.
  - If you match context-menu action ids explicitly, include `paste-values` alongside the existing cell clipboard actions.

  ## Validation
  - pointer modifier policy contract passed
  - cell pointer-down router contract passed for additive Ctrl/Cmd forwarding
  - context-menu action router contract passed for values-only paste dispatch

## 0.2.0

### Minor Changes

- ## Summary

  Added true cell-level refresh pipeline across DataGrid packages. `@affino/datagrid-core` now exposes `refreshCellsByRowKeys`, `refreshCellsByRanges`, and `onCellsRefresh` with deterministic batching and viewport-aware emission. `@affino/datagrid-orchestration` adds `useDataGridCellRefreshBatcher` (including batching policy knobs and telemetry hook). `@affino/datagrid-vue` wires adapter-side handling for targeted visible-cell updates and refresh event propagation.

  ## User impact

  Integrators can refresh only impacted cells without forcing full `rowModel.refresh()` paths, with better control in high-churn scenarios and improved hooks for diagnostics/telemetry.

  ## Migration
  - No migration required.
  - Existing `refresh()` flows remain supported.
  - Optional adoption:
    - call `api.refreshCellsByRowKeys(...)` / `api.refreshCellsByRanges(...)` in place of broad refreshes,
    - optionally use `useDataGridCellRefreshBatcher(...)` to coalesce high-frequency updates.

  ## Validation
  - datagrid strict contracts: passed
  - datagrid unit/integration: passed
  - e2e: passed
  - visual: passed
  - benchmark regression gate: passed
  - full `quality:max`: passed

### Patch Changes

- 2c21940: ## Summary

  Stabilized DataGrid runtime behavior and release-readiness updates in orchestration-adjacent flows, including managed wheel scroll handling refinements and quality gate alignment for release.

  ## User impact

  Consumers of `@affino/datagrid-orchestration` get a patch-level update with improved runtime consistency and no intended breaking API changes.

  ## Migration
  - No migration required.

  ## Validation
  - quality gates: `pnpm run quality:max` passed
  - benchmark/performance gates: `pnpm run bench:regression` passed (including tree-workload gate)

- d57cfba: ## Summary

  Added reusable DataGrid orchestration primitives for linked-pane scroll sync, resize click guard, initial viewport recovery, and row-selection model (anchor/shift/reconcile).

  ## User impact

  Consumers get a patch update with new advanced APIs for moving complex grid interaction behavior from component-local code into package-level composables.

  ## Migration
  - No migration required.
  - Optional adoption: replace local component logic with new APIs:
    - `useDataGridLinkedPaneScrollSync`
    - `useDataGridResizeClickGuard`
    - `useDataGridInitialViewportRecovery`
    - `useDataGridRowSelectionModel`

  ## Validation
  - `pnpm --filter @affino/datagrid-orchestration type-check:public`
  - `pnpm --filter @affino/datagrid-vue type-check:public`

- Updated dependencies
- Updated dependencies [b278a99]
  - @affino/datagrid-core@0.2.0
