# @affino/datagrid-core

## 0.14.3

### Fixed

- Add Node.js ESM extensions to emitted declaration imports for `NodeNext` consumers.

## 0.14.1

### Fixed

- Hardened lifecycle disposal so queued exclusive operations settle and no new work starts after disposal.
- Validated restored cell-selection targets against current row identities when rows are not restored with the selection.
- Fixed incremental projection, tree materialization, optimistic updates, and scheduler edge cases found by audit.

### Validation

- Core type-check, strict contract suite, and public build passed.

## 0.14.0

### Added

- Exported viewport virtualization constants and frame-budget types from the advanced entry point.

### Fixed

- Kept positional selection current across viewport-only row-model revisions and preserved row-height overrides by row ID across projection changes.

## 0.13.0

### Added

- Added synchronous read views with projection coverage, snapshot-bound cell value resolution, and structured row ID resolution.
- Added scoped selection revisions, stable-ID row heights, state restore validation/reports, and transaction batch failure details.

### Changed

- Defined column replacement, datasource flush, selection scope, and formula lifecycle contracts.

## 0.12.0

### Added

- Added row projection resolution for locating rows in the current client projection and distinguishing hidden, collapsed, and unloaded rows.

## 0.11.0

### Added

- Added framework-independent row-selection snapshots, modifier-aware intent transitions, projection range resolution, and preview/commit/cancel session primitives.

## 0.10.0

### Breaking Changes

- Removed `createClientRowModel`, `ClientRowModel`, and `CreateClientRowModelOptions` from the stable package root. Full-featured consumers can migrate imports to `@affino/datagrid-core/advanced-client-row-model`, where the factory and types use the explicit `Advanced` names. This keeps grouping, pivot, aggregation, and formula capabilities available while making their bundle cost opt-in.

### Added

- Added the optional `scrollToColumn` runtime capability for renderer-driven column navigation.

## 0.9.0

### Added

- Added `rows:edited`, an exact post-apply row delta event with row IDs, changed fields, old/new values, and grid/application source metadata.
- Added the optional DataGridDataSource.summarizeSelection() contract for exact server-side aggregates over selected ranges, including active projection and consistency metadata.

### Validation

- Core and dependent package type checks, package builds, row-delta contracts, and packed consumer type checks passed.


## 0.7.0

### Minor Changes

- Added stable row-ID lookup and source-row deletion APIs with capability checks.
- Added formula and computed-field unregister lifecycle with dependency cleanup.
- Added `rows.batchMutations()` for coalesced client row-model recomputation.
- Added opt-in atomic local state restoration via `state.set(..., { atomic: true })`.
- Clarified mutation origins, index spaces, transaction participation, and lifecycle guarantees.

### Validation

- Core typecheck, public build, contract tests, adapter exposure tests, and package packing passed.

## 0.6.0

### Minor Changes

- Added bounded logical/physical viewport mapping for massive row counts.
- Added opt-in sparse pivot storage with bounded dense materialization and global datasource cache byte budgets.
- Added tree projection chunked replacement for large subtree toggles.

### Validation

- Core contracts and type-check passed.
- Perf contracts: 61/61, score 10.00/10.
- Node benchmark evidence is recorded in the Astra audit; browser evidence remains CI Chromium dependent.


## 0.5.0

### Minor Changes

- ## Summary

  Improved DataGrid performance across client projection hot paths, tree filter/sort workloads, datasource churn heap measurement, and benchmark regression coverage.

  ## User impact

  Large client-side and server-backed grids spend less time in filter/sort and churn-heavy paths, with more stable benchmark telemetry for release gates.

  ## Migration
  - No migration required.

  ## Validation
  - datasource churn, tree workload, benchmark report, and perf-contract gates passed

### Patch Changes

- ## Summary

  Added typed server datasource operation contracts for copy, cut, clear/delete, paste, fill, and range move over unloaded server-backed selections.

  ## User impact

  Server datasource integrations can implement `DataGridDataSource.executeOperation(...)` for delegated operations without changing client row-model behavior.

  ## Migration
  - No migration required.
  - Optional adoption: implement `executeOperation(...)` on server-backed datasources that need unloaded-row operations.

  ## Validation
  - package type-check passed

- ## Summary

  Introduced typed internal datasource runtime signals for pull lifecycle, cache invalidation, viewport coverage, and optimistic mutation transitions.

  ## User impact

  No public API or browser behavior change expected. Datasource services now have explicit signal payloads for internal coordination instead of relying only on direct orchestration calls.

  ## Migration
  - No migration required.

  ## Validation
  - datasource signal regressions, datasource-backed row model regressions, package type-check, and architecture gate passed

- ## Summary

  Added internal datasource runtime lifecycle contracts for scheduler, transport coordination, cache, invalidation, telemetry, and optimistic mutation services.

  ## User impact

  No public API or browser behavior change expected. Server datasource internals now share deterministic `init`, `attach`, `suspend`, `resume`, and `dispose` transitions for the next architecture slices.

  ## Migration
  - No migration required.

  ## Validation
  - datasource lifecycle regressions, datasource-backed row model regressions, package type-check, and architecture gate passed

- ## Summary

  Formalized server datasource runtime phases behind an internal state machine and now derives the existing `loading`, `initialLoading`, and `refreshing` snapshot flags from that helper.

  ## User impact

  No public API or browser behavior change expected. Runtime states such as invalidation, prefetch, optimistic mutation, stale-retained cache, and error recovery are now explicit internally for the next datasource architecture slices.

  ## Migration
  - No migration required.

  ## Validation
  - datasource runtime state-machine regressions, datasource-backed row model regressions, package type-check, and architecture gate passed

- ## Summary

  Split server datasource row-model internals into focused scheduler, transport coordinator, cache manager, invalidation engine, telemetry runtime, and optimistic mutation engine modules.

  ## User impact

  No public API or browser behavior change expected. The server datasource implementation is easier to maintain and extend without growing `dataSourceBackedRowModel`.

  ## Migration
  - No migration required.

  ## Validation
  - datasource-backed row model regressions and package type-check passed

- ## Summary

  Narrowed datasource invalidation refreshes to the affected visible block and attached the active group expansion tree context for grouped server projections.

  ## User impact

  Server-backed grouped grids keep visible rows stable during invalidation while avoiding broad viewport refetches when only a branch/block changed.

  ## Migration
  - No migration required.

  ## Validation
  - focused datasource-backed row model invalidation regressions passed

- ## Summary

  Replaced the datasource row cache after server-backed group expansion changes succeed, so branch expand/collapse cannot keep out-of-window rows from the previous projected layout as valid cache entries.

  ## User impact

  Server-side grouped grids avoid stale rows when a group expands or collapses and previously cached rows shift to different indexes.

  ## Migration
  - No migration required.

  ## Validation
  - focused datasource-backed row model regression passed

- ## Summary

  Added the canonical quick filter contract to `DataGridFilterSnapshot`, including client projection support, worker-safe snapshot propagation, data-source request serialization, and guardrail documentation.

  ## User impact

  Integrators can now implement grid-wide text filtering through the existing `filterModel` surface. Quick filter composes with column/style/advanced filters, runs before sort/group/pivot/pagination, and is carried through data-source pull requests for server-side interpretation.

  ## Migration
  - No migration required.
  - Optional adoption:
    - add `filterModel.quickFilter` with `query`, optional `columns`, and optional `mode`,
    - use explicit `quickFilter.columns` when server or facade defaults should be deterministic,
    - apply `quickFilter` inside server data sources rather than adding a separate top-level pull request search field.

  ## Validation
  - core filter/projection/data-source regressions passed during staged implementation
  - worker parity and structured-clone coverage passed
  - server client and sandbox adapter serialization coverage passed
  - quick filter benchmark scenario added for client row-model scale checks

- ## Summary

  Added effective-value hooks for client filtering, histograms, and selection summary so package consumers can resolve workbook/formula/display values without mutating raw row payloads. The public core surface now also exports the reusable selection-cell resolver and the stable bivariant callback helper used by higher-level typed facades.

  The spreadsheet helpers now also expose reusable formula-reference bounds and decoration builders so workbook-style adapters can derive overlay lanes from parsed formula references without duplicating sheet/column range resolution in UI components.

  ## User impact

  Integrators can keep value-set filters, advanced filter predicates, column histograms, and selection aggregates aligned with what the user actually sees in the grid. This is especially useful for formula-backed columns, derived display labels, and workbook adapters that should filter or summarize effective values instead of stored source fields.

  Spreadsheet shells can now build formula reference overlays from a shared core helper instead of reimplementing reference-to-range resolution per frontend package.

  ## Migration
  - No migration required.
  - Optional adoption:
    - pass `readFilterCell` to `createClientRowModel(...)` when filters and histograms must read effective values,
    - pass `readSelectionCell` to `api.selection.summarize(...)` or `createDataGridSelectionSummary(...)` when aggregates should use display/formula results.
    - replace local formula-reference range builders with `resolveDataGridSpreadsheetFormulaReferenceBounds(...)` / `createDataGridSpreadsheetFormulaReferenceDecorations(...)` when building spreadsheet overlays.

  ## Validation
  - targeted `clientRowModel` regression for `readFilterCell` passed
  - targeted `selectionSummary` regression for `readSelectionCell` precedence/fallback passed
  - targeted spreadsheet formula reference decoration unit coverage passed
  - downstream facade and workbook regressions updated against the new effective-value path

## 0.3.5

### Patch Changes

- ## Summary

  Promoted typed selection event payloads through the stable core public surface so downstream packages can import `DataGridApiSelectionChangedEvent` and `DataGridApiRowSelectionChangedEvent` without deep/internal coupling.

  ## User impact

  Package consumers and adapter layers can now depend on canonical exported selection event typings from `@affino/datagrid-core`.

  ## Migration
  - No migration required.
  - Optional adoption: replace local/deep-imported selection event payload types with the public core exports.

  ## Validation
  - `pnpm --filter @affino/datagrid-core build`
  - downstream `@affino/datagrid-vue` public build/type-check unblocked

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

- b278a99: ## Summary

  Describe what changed in one short paragraph.

  ## User impact

  State the visible impact for integrators/end users.

  ## Migration
  - `No migration required`, or
  - exact migration steps with before/after API examples.

  ## Validation

  List evidence:
  - tests run (unit/integration/critical e2e)
  - quality gates result
  - benchmark/performance gate result (if relevant)
# @affino/datagrid-core

## 0.14.2

### Fixed

- Depend on the Node-resolvable `@affino/datagrid-plugins@0.2.3` release.
- Rebuild public output before packing.

### Validation

- Public build and native Node 26 packed consumer fixture.
