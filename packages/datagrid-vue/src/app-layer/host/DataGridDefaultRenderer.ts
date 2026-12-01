import {
  type Component,
  type CSSProperties,
  computed,
  defineAsyncComponent,
  defineComponent,
  h,
  inject,
  markRaw,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  toRaw,
  watch,
  type PropType,
  type Ref,
} from "vue"
import type {
  DataGridAggOp,
  DataGridAggregationModel,
  DataGridColumnPin,
  DataGridColumnSnapshot,
  DataGridFilterSnapshot,
  DataGridGroupBySpec,
  DataGridPivotSpec,
  DataGridRowNode,
  DataGridRowModel,
  DataGridSortState,
  UseDataGridRuntimeResult,
  DataGridActivateCellOptions,
  DataGridActivateCellResult,
  DataGridActivateCellTarget,
} from "@affino/datagrid-vue/headless"
import {
  cloneDataGridFilterSnapshot,
  useDataGridContextMenu,
  type GridSelectionPointLike,
  type DataGridRowId,
  type DataGridRowSelectionSnapshot,
} from "@affino/datagrid-vue/headless"
import {
  useDataGridAppColumnLayoutPanel,
  type DataGridAppColumnLayoutDraftColumn,
  type DataGridAppAdvancedFilterColumnOption,
} from "@affino/datagrid-vue/app"
import type { UseDataGridAppAdvancedFilterBuilderResult } from "@affino/datagrid-vue/app"
import type { DataGridClipboardPasteResult } from "../dataGridClipboardPasteResult"
import {
  useDataGridContextMenuActionRouter,
  useDataGridContextMenuAnchor,
  useDataGridViewportContextMenuRouter,
} from "@affino/datagrid-vue/advanced"
import type { DataGridContextMenuActionId } from "@affino/datagrid-vue/headless"
import DataGridModuleHost, {
  type DataGridAppInspectorPanel,
  type DataGridAppToolbarModule,
} from "./DataGridModuleHost"
import DataGridHistoryToolbarButton from "./DataGridHistoryToolbarButton"
import DataGridGroupByToolbar from "./DataGridGroupByToolbar"
import DataGridQuickFilterInput from "./DataGridQuickFilterInput"
import DataGridXlsxExportToolbarButton from "../exportDataGridXlsxToolbarButton"
import { exportDataGridXlsx, type DataGridXlsxExportProgress, type DataGridXlsxExportProp } from "../exportDataGridXlsx"
import DataGridTableStage from "../stage/DataGridTableStage.vue"
import DataGridColumnLayoutPopover from "../overlays/DataGridColumnLayoutPopover.vue"
import {
  resolveDataGridAdvancedFilterOperatorLabel,
  type DataGridAdvancedFilterOptions,
  type DataGridResolvedAdvancedFilterLabels,
} from "../config/dataGridAdvancedFilter"
import type { DataGridResolvedQuickFilterOptions } from "../config/dataGridQuickFilter"
import type { DataGridThemeProp } from "../theme/dataGridTheme"
import { resolveDataGridThemeTokens } from "../theme/dataGridTheme"
import type { DataGridAggregationsOptions, DataGridAggregationPanelItem } from "../config/dataGridAggregations"
import type { DataGridFindReplaceOptions } from "../config/dataGridFindReplace"
import type { DataGridGridLinesOptions } from "../config/dataGridGridLines"
import { normalizeDataGridAppFilterModel } from "../config/dataGridFilterNormalization"
import type { DataGridAppColumnInput } from "../config/dataGridFormulaOptions"
import type { DataGridAuthoredRendererPolicy } from "../config/dataGridRendererPolicy"
import type { DataGridExternalFilterIndicator } from "../config/dataGridExternalFilterIndicators"
import type { DataGridSavedViewInteractionController } from "../config/dataGridSavedView"
import type { DataGridEmptyStateAlignment, DataGridEmptyStateProps, DataGridEmptyStateRenderer } from "../config/dataGridEmptyState"
import type { DataGridCellEditablePredicate } from "../dataGridEditability"
import type { DataGridColumnLayoutOptions } from "../config/dataGridColumnLayout"
import type { DataGridToolbarLayoutProp } from "../config/dataGridToolbarLayout"
import type { DataGridRowHeaderAction } from "../config/dataGridRowSelection"
import type { GroupingPresentationOptions } from "../config/dataGridGroupingPresentation"
import type { DataGridColumnReorderOptions } from "../config/dataGridColumnReorder"
import {
  resolveDataGridColumnMenuActionOptions,
  resolveDataGridColumnMenuCustomItems,
  resolveDataGridColumnMenuDisabledItems,
  resolveDataGridColumnMenuDisabledReasons,
  resolveDataGridColumnMenuLabels,
  resolveDataGridColumnMenuItems,
  type DataGridColumnMenuOptions,
} from "../overlays/dataGridColumnMenu"
import {
  resolveDataGridCellMenuActionOptions,
  resolveDataGridCellMenuCustomItems,
  resolveDataGridCellMenuDisabledItems,
  resolveDataGridCellMenuDisabledReasons,
  resolveDataGridCellMenuItems,
  resolveDataGridCellMenuLabels,
  resolveDataGridRowIndexMenuActionOptions,
  resolveDataGridRowIndexMenuDisabledItems,
  resolveDataGridRowIndexMenuDisabledReasons,
  resolveDataGridRowIndexMenuItems,
  type DataGridCellMenuActionKey,
  type DataGridCellMenuCustomItem,
  type DataGridCellMenuCustomLeafItem,
  type DataGridCellMenuDisabledReasons,
  type DataGridCellMenuItemKey,
  type DataGridCellMenuOptions,
  type DataGridRowIndexMenuActionKey,
  type DataGridRowIndexMenuOptions,
} from "../overlays/dataGridContextMenu"
import type {
  DataGridAppViewMode,
  DataGridGanttProp,
} from "../config/dataGridAppView"
import type { DataGridResolvedChromeOptions, DataGridToolbarPlacement } from "../config/dataGridChrome"
import type { DataGridRowReorderOptions } from "../config/dataGridRowReorder"
import { DATA_GRID_ROW_SELECTION_DEFAULT_COLUMN_WIDTH } from "../config/dataGridRowSelection"
import type { DataGridLayoutMode } from "../config/dataGridLayout"
import type { StickyGroupRowsOptions } from "../config/dataGridStickyGroupRows"
import type { DataGridPlaceholderRowsOptions } from "../config/dataGridPlaceholderRows"
import type { DataGridVirtualizationOptions } from "../config/dataGridVirtualization"
import { useDataGridTableStageRuntime } from "../stage/useDataGridTableStageRuntime"
import type { DataGridTableStageHistoryAdapter } from "../stage/useDataGridTableStageHistory"
import { isDataGridPlaceholderSurfaceRow } from "../stage/useDataGridTableStagePlaceholderRows"
import { resolveAdvancedFilterDraftClausesFromFilterModel } from "../advancedFilterDraftClauses"
import {
  type UseDataGridAppFindReplaceResult,
  type DataGridFindReplaceVisualTarget,
} from "../useDataGridAppFindReplace"
import type { DataGridHistoryController, DataGridResolvedHistoryOptions } from "../dataGridHistory"
import type {
  DataGridStructuralRowActionHandler,
  DataGridStructuralRowActionId,
} from "../dataGridStructuralRowActions"
import type {
  DataGridActiveColumnMenuState,
  DataGridColumnMenuOpenReason,
  DataGridColumnMenuValueEntriesResult,
  DataGridHeaderFilterDraft,
  DataGridTableStageCenterPaneDiagnostics,
  DataGridTableStageCellClass,
  DataGridTableStageCustomOverlay,
} from "../stage/dataGridTableStage.types"
import { isTouchGeneratedMouseEvent } from "../stage/dataGridMouseEventGuards"
import { dataGridGanttStageKey } from "../gantt/dataGridGanttStageContext"

type DataGridMode = "base" | "tree" | "pivot" | "worker"

const DataGridAdvancedFilterPopover = defineAsyncComponent(() => import("../overlays/DataGridAdvancedFilterPopover.vue"))
const DataGridAggregationsPopover = defineAsyncComponent(() => import("../overlays/DataGridAggregationsPopover.vue"))
const DataGridFindReplacePopover = defineAsyncComponent(() => import("../overlays/DataGridFindReplacePopover.vue"))

interface SortToggleState {
  key: string
  direction: "asc" | "desc"
}

interface ColumnMenuSortRequest {
  columnKey: string
  direction: "asc" | "desc" | null
  nextSortState: SortToggleState[]
}

interface DataGridDefaultRendererPerfSample {
  scope: string
  ts: number
  totalMs: number
  [key: string]: string | number
}

type DataGridDefaultRendererPerfStore = {
  push?: (sample: DataGridDefaultRendererPerfSample) => void
}

const DATA_GRID_PERF_STORE_KEY = "__AFFINO_DATAGRID_PERF__"
const DATA_GRID_SLOW_SORT_THRESHOLD_MS = 50

type DataGridColumnFilterEntry = DataGridFilterSnapshot["columnFilters"][string]
type DataGridAdvancedExpressionEntry = NonNullable<DataGridFilterSnapshot["advancedExpression"]>
export type DataGridDefaultRendererRuntime = {
  api: UseDataGridRuntimeResult<Record<string, unknown>>["api"]
  syncBodyRowsInRange: UseDataGridRuntimeResult<Record<string, unknown>>["syncBodyRowsInRange"]
  setViewportRange: UseDataGridRuntimeResult<Record<string, unknown>>["setViewportRange"]
  setRows?: UseDataGridRuntimeResult<Record<string, unknown>>["setRows"]
  rowPartition: UseDataGridRuntimeResult<Record<string, unknown>>["rowPartition"]
  virtualWindow: UseDataGridRuntimeResult<Record<string, unknown>>["virtualWindow"]
  columnSnapshot: UseDataGridRuntimeResult<Record<string, unknown>>["columnSnapshot"]
  setVirtualWindowRange?: (range: { start: number; end: number }) => void
  getBodyRowAtIndex: (rowIndex: number) => import("@affino/datagrid-vue/headless").DataGridRowNode<Record<string, unknown>> | null
  resolveBodyRowIndexById: (rowId: string | number) => number
  scrollToRow: UseDataGridRuntimeResult<Record<string, unknown>>["scrollToRow"]
  scrollToColumn: UseDataGridRuntimeResult<Record<string, unknown>>["scrollToColumn"]
  registerCellActivationAdapter: (
    handler: (target: DataGridActivateCellTarget, options?: DataGridActivateCellOptions) => Promise<DataGridActivateCellResult>,
  ) => () => void
}

type DataGridProjectedColumnZone = "pinnedLeft" | "center" | "pinnedRight"

interface DataGridProjectedColumnSnapshot {
  zoneOrder?: Partial<Record<DataGridProjectedColumnZone, readonly string[]>>
}

interface DataGridProjectedColumnsApi {
  setZoneOrder?: (zone: DataGridProjectedColumnZone, keys: readonly string[]) => void
}

function resolveColumnZone(pin: DataGridColumnPin): DataGridProjectedColumnZone {
  if (pin === "left") {
    return "pinnedLeft"
  }
  if (pin === "right") {
    return "pinnedRight"
  }
  return "center"
}

function reorderColumnZoneKeys(
  currentKeys: readonly string[],
  sourceColumnKey: string,
  targetColumnKey: string,
  placement: "before" | "after",
): string[] {
  const nextKeys = currentKeys.filter(key => key !== sourceColumnKey)
  const targetIndex = nextKeys.indexOf(targetColumnKey)
  if (targetIndex < 0) {
    return currentKeys.slice()
  }
  nextKeys.splice(placement === "after" ? targetIndex + 1 : targetIndex, 0, sourceColumnKey)
  return nextKeys
}

function normalizeToolbarModule(module: DataGridAppToolbarModule): DataGridAppToolbarModule {
  return {
    ...module,
    component: markRaw(toRaw(module.component)),
  }
}

function resolveDefaultQuickFilterColumnKeys(columns: readonly DataGridColumnSnapshot[]): readonly string[] {
  const keys: string[] = []
  for (const column of columns) {
    const key = column.key.trim()
    if (!key || column.column.capabilities?.searchable === false) {
      continue
    }
    keys.push(key)
  }
  return Object.freeze(keys)
}

function resolveDataGridPerfNow(): number {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now()
  }
  return Date.now()
}

function recordDataGridDefaultRendererPerf(sample: DataGridDefaultRendererPerfSample): void {
  if (typeof window === "undefined") {
    return
  }
  const perfWindow = window as typeof window & { [DATA_GRID_PERF_STORE_KEY]?: DataGridDefaultRendererPerfStore }
  perfWindow[DATA_GRID_PERF_STORE_KEY]?.push?.(sample)
}

function requestDataGridAnimationFrame(callback: () => void): number | null {
  if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
    return window.requestAnimationFrame(callback)
  }
  const timeoutId = globalThis.setTimeout(callback, 0)
  return Number(timeoutId)
}

function cancelDataGridAnimationFrame(frameId: number | null): void {
  if (frameId === null) {
    return
  }
  if (typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
    window.cancelAnimationFrame(frameId)
    return
  }
  globalThis.clearTimeout(frameId)
}

function mergeCellClasses(
  left: DataGridTableStageCellClass | null | undefined,
  right: DataGridTableStageCellClass | null | undefined,
): DataGridTableStageCellClass | null {
  if (!left) {
    return right ?? null
  }
  if (!right) {
    return left
  }

  const merged: Record<string, boolean> = {}
  const append = (value: DataGridTableStageCellClass): void => {
    if (typeof value === "string") {
      for (const token of value.split(/\s+/).filter(Boolean)) {
        merged[token] = true
      }
      return
    }
    if (Array.isArray(value)) {
      for (const token of value) {
        if (typeof token !== "string") {
          continue
        }
        for (const part of token.split(/\s+/).filter(Boolean)) {
          merged[part] = true
        }
      }
      return
    }
    for (const [key, enabled] of Object.entries(value)) {
      merged[key] = enabled === true || merged[key] === true
    }
  }

  append(left)
  append(right)

  return Object.keys(merged).length > 0 ? merged : null
}

function normalizeBaseRowHeight(value: number): number {
  if (!Number.isFinite(value)) {
    return 31
  }
  return Math.max(24, Math.trunc(value))
}

function escapeCssAttributeValue(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value)
  }
  return value.replace(/\\/g, "\\\\").replace(/\"/g, '\\"')
}

function resolveInitialSortState(sortModel: readonly DataGridSortState[] | undefined): SortToggleState[] {
  return (sortModel ?? []).map(entry => ({
    key: entry.key,
    direction: entry.direction,
  }))
}

function areSortToggleStatesEqual(left: readonly SortToggleState[], right: readonly SortToggleState[]): boolean {
  if (left.length !== right.length) {
    return false
  }
  for (let index = 0; index < left.length; index += 1) {
    const leftEntry = left[index]
    const rightEntry = right[index]
    if (leftEntry?.key !== rightEntry?.key || leftEntry?.direction !== rightEntry?.direction) {
      return false
    }
  }
  return true
}

function createEmptyFilterModel(): DataGridFilterSnapshot {
  return {
    columnFilters: {},
    advancedExpression: null,
  }
}

function cloneFilterModelState(
  filterModel: DataGridFilterSnapshot | null | undefined,
): DataGridFilterSnapshot {
  return cloneDataGridFilterSnapshot(filterModel ?? createEmptyFilterModel()) ?? createEmptyFilterModel()
}

function areFilterModelsEqual(
  left: DataGridFilterSnapshot | null | undefined,
  right: DataGridFilterSnapshot | null | undefined,
): boolean {
  return JSON.stringify(cloneDataGridFilterSnapshot(left ?? null))
    === JSON.stringify(cloneDataGridFilterSnapshot(right ?? null))
}

function normalizeColumnMenuToken(token: string): string {
  return token.startsWith("string:")
    ? `string:${token.slice("string:".length).toLowerCase()}`
    : token
}

function pruneFilterModel(filterModel: DataGridFilterSnapshot): DataGridFilterSnapshot | null {
  const columnFilters: DataGridFilterSnapshot["columnFilters"] = {}
  for (const [columnKey, entry] of Object.entries(filterModel.columnFilters ?? {})) {
    if (entry.kind === "valueSet") {
      const tokens = Array.from(new Set(
        (entry.tokens ?? [])
          .map(token => normalizeColumnMenuToken(String(token ?? "")))
          .filter(token => token.length > 0),
      ))
      if (tokens.length === 0) {
        continue
      }
      columnFilters[columnKey] = {
        kind: "valueSet",
        tokens,
      }
      continue
    }
    columnFilters[columnKey] = {
      kind: "predicate",
      operator: entry.operator,
      value: entry.value,
      value2: entry.value2,
      caseSensitive: entry.caseSensitive,
    }
  }
  const advancedExpression = filterModel.advancedExpression ?? null
  const quickFilter = cloneDataGridFilterSnapshot({
    columnFilters: {},
    advancedExpression: null,
    quickFilter: filterModel.quickFilter,
  })?.quickFilter ?? null
  if (
    Object.keys(columnFilters).length === 0
    && !advancedExpression
    && !quickFilter
  ) {
    return null
  }
  return {
    columnFilters,
    advancedExpression,
    ...(quickFilter ? { quickFilter } : {}),
  }
}

function resolveInitialFilterTexts(filterModel: DataGridFilterSnapshot | null | undefined): Record<string, string> {
  const result: Record<string, string> = {}
  const columnFilters = filterModel?.columnFilters ?? {}
  for (const [columnKey, filter] of Object.entries(columnFilters)) {
    if (filter?.kind === "predicate" && typeof filter.value === "string") {
      result[columnKey] = filter.value
    }
  }
  return result
}

function cloneRowData<TRow>(row: TRow): TRow {
  if (typeof globalThis.structuredClone === "function") {
    try {
      return globalThis.structuredClone(row)
    }
    catch {
      // Fall back to a plain-data clone when rows carry live references such as Window.
    }
  }
  return cloneRowDataFallback(row, new WeakMap<object, unknown>())
}

function cloneRowDataFallback<TRow>(row: TRow, seen: WeakMap<object, unknown>): TRow {
  if (row == null || typeof row !== "object") {
    return row
  }
  if (row instanceof Date) {
    return new Date(row.getTime()) as TRow
  }
  if (Array.isArray(row)) {
    if (seen.has(row)) {
      return seen.get(row) as TRow
    }
    const cloned: unknown[] = []
    seen.set(row, cloned)
    for (const value of row) {
      cloned.push(cloneRowDataFallback(value, seen))
    }
    return cloned as TRow
  }
  if (isPlainRowObject(row)) {
    if (seen.has(row)) {
      return seen.get(row) as TRow
    }
    const cloned: Record<string, unknown> = {}
    seen.set(row, cloned)
    for (const [key, value] of Object.entries(row)) {
      cloned[key] = cloneRowDataFallback(value, seen)
    }
    return cloned as TRow
  }
  if (row && typeof row === "object") {
    return { ...(row as Record<string, unknown>) } as TRow
  }
  return row
}

function isPlainRowObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") {
    return false
  }
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function serializeRowClipboardRows(rows: readonly Record<string, unknown>[]): string | null {
  const seen = new WeakSet<object>()
  try {
    return JSON.stringify(rows, (_key, value: unknown) => {
      if (value == null || typeof value !== "object") {
        return value
      }
      if (value instanceof Date) {
        return value.toISOString()
      }
      if (Array.isArray(value) || isPlainRowObject(value)) {
        if (seen.has(value)) {
          return undefined
        }
        seen.add(value)
        return value
      }
      return undefined
    })
  }
  catch {
    return null
  }
}

const AFFINO_ROW_CLIPBOARD_MIME = "application/x-affino-datagrid-rows+json"
const ROW_CLIPBOARD_KIND = "affino.datagrid.rows"
const ROW_CLIPBOARD_VERSION = 1

type RowClipboardOperation = "copy" | "cut"

type AffinoRowClipboardPayload = {
  kind: typeof ROW_CLIPBOARD_KIND
  version: typeof ROW_CLIPBOARD_VERSION
  operation: RowClipboardOperation
  sourceGridId: string
  sourceInstanceId: string
  token: string
  schema: {
    columnKeys: readonly string[]
  }
  rows: readonly {
    rowId: string
    data: Record<string, unknown>
  }[]
}

function serializeClipboardTsvField(value: unknown): string {
  const normalized = value == null ? "" : String(value).replace(/\r\n/g, "\n").replace(/\r/g, "\n")
  if (normalized.includes("\t") || normalized.includes("\n") || normalized.includes("\"")) {
    return "\"" + normalized.replace(/"/g, "\"\"") + "\""
  }
  return normalized
}

function parseClipboardTsv(payload: string): string[][] {
  const normalized = payload.replace(/\r\n/g, "\n").replace(/\r/g, "\n")
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotedField = false
  let atFieldStart = true

  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index]
    if (inQuotedField) {
      if (char === "\"") {
        if (normalized[index + 1] === "\"") {
          field += "\""
          index += 1
        } else {
          inQuotedField = false
          atFieldStart = false
        }
      } else {
        field += char
      }
      continue
    }
    if (char === "\"" && atFieldStart) {
      inQuotedField = true
      atFieldStart = false
      continue
    }
    if (char === "\t") {
      row.push(field)
      field = ""
      atFieldStart = true
      continue
    }
    if (char === "\n") {
      row.push(field)
      rows.push(row)
      row = []
      field = ""
      atFieldStart = true
      continue
    }
    field += char
    atFieldStart = false
  }

  row.push(field)
  rows.push(row)
  if (normalized.endsWith("\n") && rows.length > 1) {
    const trailing = rows[rows.length - 1]
    if (trailing?.length === 1 && trailing[0] === "") {
      rows.pop()
    }
  }
  return rows
}

function escapeHtmlText(value: unknown): string {
  return (value == null ? "" : String(value))
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function cloneAggregationModelState<TRow>(
  model: DataGridAggregationModel<TRow> | null | undefined,
): DataGridAggregationModel<TRow> | null {
  if (!model) {
    return null
  }
  return {
    columns: model.columns.map(column => ({ ...column })),
    basis: model.basis === "source" ? "source" : "filtered",
  }
}

function cloneGroupBySpec(groupBy: DataGridGroupBySpec | null | undefined): DataGridGroupBySpec | null {
  if (!groupBy) {
    return null
  }
  return {
    fields: [...groupBy.fields],
    expandedByDefault: groupBy.expandedByDefault,
  }
}

function formatFilterDisplayValue(value: unknown): string {
  if (value == null) {
    return "blank"
  }
  if (value instanceof Date) {
    return value.toISOString()
  }
  if (typeof value === "string") {
    return `"${value}"`
  }
  return String(value)
}

function formatColumnFilterOperator(operator: string, labels: DataGridResolvedAdvancedFilterLabels): string {
  return resolveDataGridAdvancedFilterOperatorLabel(labels, operator)
}

function decodeColumnFilterToken(token: string, labels: DataGridResolvedAdvancedFilterLabels): string {
  const normalized = String(token ?? "")
  if (normalized === "null") {
    return labels.blankValueLabel
  }
  const separatorIndex = normalized.indexOf(":")
  if (separatorIndex < 0) {
    return normalized
  }
  const kind = normalized.slice(0, separatorIndex)
  const payload = normalized.slice(separatorIndex + 1)
  if (
    kind === "string"
    || kind === "number"
    || kind === "boolean"
    || kind === "bigint"
    || kind === "date"
    || kind === "repr"
    || kind === "json"
  ) {
    return payload
  }
  return normalized
}

function formatColumnFilterSummary(
  label: string,
  filter: DataGridColumnFilterEntry,
  labels: DataGridResolvedAdvancedFilterLabels,
): string {
  if (filter.kind === "valueSet") {
    if (filter.tokens.length === 1) {
      return `${label}: ${decodeColumnFilterToken(filter.tokens[0] ?? "", labels)}`
    }
    return `${label}: ${filter.tokens.length} ${labels.valuesSummaryLabel}`
  }
  if (filter.operator === "between") {
    return `${label} ${formatColumnFilterOperator(filter.operator, labels)} ${formatFilterDisplayValue(filter.value)} ${labels.betweenJoiner} ${formatFilterDisplayValue(filter.value2)}`
  }
  if (
    filter.operator === "isEmpty"
    || filter.operator === "notEmpty"
    || filter.operator === "isNull"
    || filter.operator === "notNull"
  ) {
    return `${label} ${formatColumnFilterOperator(filter.operator, labels)}`
  }
  return `${label} ${formatColumnFilterOperator(filter.operator, labels)} ${formatFilterDisplayValue(filter.value)}`
}

function formatAdvancedExpressionSummary(
  expression: DataGridAdvancedExpressionEntry,
  resolveColumnLabel: (columnKey: string) => string,
  labels: DataGridResolvedAdvancedFilterLabels,
): string {
  if (expression.kind === "condition") {
    const label = resolveColumnLabel(expression.key)
    if (expression.operator === "between") {
      return `${label} ${formatColumnFilterOperator(expression.operator, labels)} ${formatFilterDisplayValue(expression.value)} ${labels.betweenJoiner} ${formatFilterDisplayValue(expression.value2)}`
    }
    if (
      expression.operator === "isEmpty"
      || expression.operator === "notEmpty"
      || expression.operator === "isNull"
      || expression.operator === "notNull"
    ) {
      return `${label} ${formatColumnFilterOperator(expression.operator, labels)}`
    }
    return `${label} ${formatColumnFilterOperator(expression.operator, labels)} ${formatFilterDisplayValue(expression.value)}`
  }
  if (expression.kind === "not") {
    return `${labels.notOperatorLabel} (${formatAdvancedExpressionSummary(expression.child, resolveColumnLabel, labels)})`
  }
  const join = expression.operator === "or" ? labels.joins.or : labels.joins.and
  return expression.children
    .map(child => formatAdvancedExpressionSummary(child, resolveColumnLabel, labels))
    .filter(part => part.length > 0)
    .join(` ${join} `)
}

function formatAdvancedSummaryPrefix(summary: string, labels: DataGridResolvedAdvancedFilterLabels): string {
  return labels.activeSummaryPrefix.length > 0 ? `${labels.activeSummaryPrefix}: ${summary}` : summary
}

const NUMERIC_AGG_OPS: readonly DataGridAggOp[] = [
  "sum",
  "avg",
  "min",
  "max",
  "count",
  "countNonNull",
  "first",
  "last",
]
const ORDERED_AGG_OPS: readonly DataGridAggOp[] = [
  "min",
  "max",
  "count",
  "countNonNull",
  "first",
  "last",
]
const BASIC_AGG_OPS: readonly DataGridAggOp[] = [
  "count",
  "countNonNull",
  "first",
  "last",
]

function resolveAllowedAggregationOps(dataType: string | undefined): readonly DataGridAggOp[] {
  if (dataType === "number" || dataType === "currency" || dataType === "percent") {
    return NUMERIC_AGG_OPS
  }
  if (dataType === "date" || dataType === "datetime") {
    return ORDERED_AGG_OPS
  }
  return BASIC_AGG_OPS
}

const CELL_MENU_ACTION_IDS_BY_ITEM = {
  clipboard: ["cut", "copy", "paste"],
  pasteSpecial: ["paste-values"],
  edit: ["clear"],
} satisfies Readonly<Record<string, readonly RendererContextMenuActionId[]>>

const ROW_INDEX_MENU_ACTION_IDS_BY_ITEM = {
  insert: ["insert-row-above", "insert-row-below"],
  clipboard: ["cut-row", "copy-row", "paste-row"],
  selection: ["delete-selected-rows"],
} satisfies Readonly<Record<string, readonly RendererContextMenuActionId[]>>

const PLACEHOLDER_ROW_ID_PREFIX = "__datagrid_placeholder__:"

function parsePlaceholderRowIndex(rowId: string): number {
  if (!rowId.startsWith(PLACEHOLDER_ROW_ID_PREFIX)) {
    return -1
  }
  const value = rowId.slice(PLACEHOLDER_ROW_ID_PREFIX.length)
  if (!/^\d+$/.test(value)) {
    return -1
  }
  const parsed = Number.parseInt(value, 10)
  return Number.isSafeInteger(parsed) ? parsed : -1
}

const DEFAULT_CONTEXT_MENU_ACTION_LABELS: Readonly<Record<RendererContextMenuActionId, string>> = {
  cut: "Cut",
  copy: "Copy",
  paste: "Paste",
  "paste-values": "Values only",
  clear: "Clear values",
  "insert-row-above": "Insert above",
  "insert-row-below": "Insert below",
  "copy-row": "Copy row",
  "paste-row": "Paste row",
  "cut-row": "Cut row",
  "delete-selected-rows": "Delete selected rows",
  "sort-asc": "Sort ascending",
  "sort-desc": "Sort descending",
  "sort-clear": "Clear sort",
  filter: "Filter column",
  "auto-size": "Auto size column",
}

const ROW_INDEX_MENU_SHORTCUT_HINTS: Readonly<Partial<Record<RendererContextMenuActionId, string>>> = {
  "insert-row-above": "Insert / Ctrl/Cmd+I",
  "copy-row": "Ctrl/Cmd+C",
  "paste-row": "Ctrl/Cmd+V",
  "cut-row": "Ctrl/Cmd+X",
}

type RendererContextMenuActionId =
  | DataGridContextMenuActionId
  | "paste-values"
  | "insert-row-above"
  | "insert-row-below"
  | "copy-row"
  | "paste-row"
  | "cut-row"
  | "delete-selected-rows"

type RendererContextMenuEntry = {
  kind: "action"
  id: string
  label: string
  disabled: boolean
  title: string | undefined
  actionId?: RendererContextMenuActionId
  onSelect?: () => Promise<void> | void
} | {
  kind: "submenu"
  id: string
  label: string
  disabled: boolean
  title: string | undefined
  entries: readonly RendererContextMenuEntry[]
}

type RendererRowIndexKeyboardAction = RendererContextMenuActionId | "open-row-menu"

type RendererContextMenuZone = "cell" | "range" | "header" | "row-index"

interface RendererServerHistoryStatusLike {
  canUndo?: boolean
  canRedo?: boolean
  latestUndoOperationId?: string | null
  latestRedoOperationId?: string | null
  datasetVersion?: number | null
}

interface RendererServerHistoryDataSourceLike {
  undoHistoryStack?: () => Promise<RendererServerHistoryStatusLike & { operationId?: string | null }>
  redoHistoryStack?: () => Promise<RendererServerHistoryStatusLike & { operationId?: string | null }>
  getHistoryStatus?: () => Promise<RendererServerHistoryStatusLike>
  getCachedHistoryStatus?: () => RendererServerHistoryStatusLike
  subscribeHistoryStatus?: (listener: (status: RendererServerHistoryStatusLike) => void) => () => void
}

export default defineComponent({
  name: "DataGridDefaultRenderer",
  props: {
    columnResizeHandle: {
      type: String as PropType<"header" | "body-boundary">,
      default: "header",
    },
    showHeader: {
      type: Boolean,
      default: true,
    },
    mode: {
      type: String as PropType<DataGridMode>,
      required: true,
    },
    rendererPolicy: {
      type: Object as PropType<DataGridAuthoredRendererPolicy | undefined>,
      default: undefined,
    },
    externalFilterIndicators: {
      type: Array as PropType<readonly DataGridExternalFilterIndicator[]>,
      default: () => [],
    },
    rows: {
      type: Array as PropType<readonly Record<string, unknown>[]>,
      default: () => [],
    },
    runtime: {
      type: Object as PropType<DataGridDefaultRendererRuntime>,
      required: true,
    },
    runtimeRowModel: {
      type: Object as PropType<
        Pick<DataGridRowModel<Record<string, unknown>>, "subscribe" | "getSnapshot" | "resolveRowProjection"> & {
          dataSource?: {
            resolveFillBoundary?: (request: any) => any
            commitFillOperation?: (request: any) => any
            undoFillOperation?: (request: any) => any
            redoFillOperation?: (request: any) => any
          }
        }
      >,
      required: true,
    },
    serverHistory: {
      type: Boolean,
      default: true,
    },
    reportFillWarning: {
      type: Function as PropType<((message: string) => void) | undefined>,
      default: undefined,
    },
    reportClipboardPasteResult: {
      type: Function as PropType<((result: DataGridClipboardPasteResult) => void) | undefined>,
      default: undefined,
    },
    reportCenterPaneDiagnostics: {
      type: Function as PropType<((payload: DataGridTableStageCenterPaneDiagnostics) => void) | undefined>,
      default: undefined,
    },
    reportFillPlumbingState: {
      type: Function as PropType<((layer: string, present: boolean) => void) | undefined>,
      default: undefined,
    },
    reportFillPlumbingDetail: {
      type: Function as PropType<((layer: string, value: string) => void) | undefined>,
      default: undefined,
    },
    selectionSnapshot: {
      type: Object as PropType<Ref<import("@affino/datagrid-vue/headless").DataGridSelectionSnapshot | null>>,
      required: true,
    },
    selectionAnchor: {
      type: Object as PropType<Ref<GridSelectionPointLike<DataGridRowId> | null>>,
      required: true,
    },
    rowSelectionSnapshot: {
      type: Object as PropType<Ref<DataGridRowSelectionSnapshot | null>>,
      required: true,
    },
    onCellEdit: {
      type: Function as PropType<((payload: {
        rowId: string | number
        columnKey: string
        oldValue: unknown
        newValue: unknown
        patch: {
          rowId: string | number
          data: Partial<Record<string, unknown>>
        }
      }) => void) | undefined>,
      default: undefined,
    },
    syncSelectionSnapshotFromRuntime: {
      type: Function as PropType<() => void>,
      required: true,
    },
    syncRowSelectionSnapshotFromRuntime: {
      type: Function as PropType<() => void>,
      default: () => undefined,
    },
    flushRowSelectionSnapshotUpdates: {
      type: Function as PropType<() => void>,
      default: () => undefined,
    },
    sortModel: {
      type: Array as PropType<readonly DataGridSortState[] | undefined>,
      default: undefined,
    },
    filterModel: {
      type: Object as PropType<DataGridFilterSnapshot | null | undefined>,
      default: undefined,
    },
    filterModelNormalized: {
      type: Boolean,
      default: false,
    },
    filterRow: {
      type: Boolean,
      default: false,
    },
    appColumns: {
      type: Array as PropType<readonly DataGridAppColumnInput[]>,
      default: () => [],
    },
    groupBy: {
      type: Object as PropType<DataGridGroupBySpec | null | undefined>,
      default: undefined,
    },
    groupingPresentation: {
      type: Object as PropType<GroupingPresentationOptions | undefined>,
      default: undefined,
    },
    pivotModel: {
      type: Object as PropType<DataGridPivotSpec | null | undefined>,
      default: undefined,
    },
    renderMode: {
      type: String as PropType<"virtualization" | "pagination">,
      default: "virtualization",
    },
    virtualization: {
      type: Object as PropType<DataGridVirtualizationOptions>,
      required: true,
    },
    columnMenu: {
      type: Object as PropType<DataGridColumnMenuOptions>,
      required: true,
    },
    cellMenu: {
      type: Object as PropType<DataGridCellMenuOptions>,
      required: true,
    },
    rowIndexMenu: {
      type: Object as PropType<DataGridRowIndexMenuOptions>,
      required: true,
    },
    columnLayout: {
      type: Object as PropType<DataGridColumnLayoutOptions>,
      required: true,
    },
    columnReorder: {
      type: Object as PropType<DataGridColumnReorderOptions>,
      required: true,
    },
    aggregations: {
      type: Object as PropType<DataGridAggregationsOptions>,
      required: true,
    },
    advancedFilter: {
      type: Object as PropType<DataGridAdvancedFilterOptions>,
      required: true,
    },
    quickFilter: {
      type: Object as PropType<DataGridResolvedQuickFilterOptions>,
      required: true,
    },
    findReplace: {
      type: Object as PropType<DataGridFindReplaceOptions>,
      required: true,
    },
    gridLines: {
      type: Object as PropType<DataGridGridLinesOptions>,
      required: true,
    },
    rowHeightMode: {
      type: String as PropType<"fixed" | "auto">,
      default: "fixed",
    },
    stickyGroupRows: {
      type: Object as PropType<StickyGroupRowsOptions>,
      default: () => ({ enabled: false, mode: "root-only", transition: "push-off" }),
    },
    baseRowHeight: {
      type: Number,
      default: 31,
    },
    layoutMode: {
      type: String as PropType<DataGridLayoutMode>,
      default: "fill",
    },
    minRows: {
      type: Number as PropType<number | null>,
      default: null,
    },
    maxRows: {
      type: Number as PropType<number | null>,
      default: null,
    },
    placeholderRows: {
      type: Object as PropType<DataGridPlaceholderRowsOptions<Record<string, unknown>>>,
      required: true,
    },
    fillHandle: {
      type: Boolean,
      default: false,
    },
    enableCellSelection: {
      type: Boolean,
      default: true,
    },
    rangeMove: {
      type: Boolean,
      default: false,
    },
    rowHover: {
      type: Boolean,
      default: false,
    },
    stripedRows: {
      type: Boolean,
      default: false,
    },
    readSelectionCell: {
      type: Function as PropType<((row: DataGridRowNode<Record<string, unknown>>, columnKey: string) => unknown) | undefined>,
      default: undefined,
    },
    cellClass: {
      type: Function as PropType<((
        row: DataGridRowNode<Record<string, unknown>>,
        rowIndex: number,
        column: DataGridColumnSnapshot,
        columnIndex: number,
      ) => DataGridTableStageCellClass | null | undefined) | undefined>,
      default: undefined,
    },
    cellStyle: {
      type: Function as PropType<((
        row: DataGridRowNode<Record<string, unknown>>,
        rowIndex: number,
        column: DataGridColumnSnapshot,
        columnIndex: number,
      ) => CSSProperties | null | undefined) | undefined>,
      default: undefined,
    },
    showRowIndex: {
      type: Boolean,
      default: true,
    },
    indexColumnStyle: {
      type: Object as PropType<CSSProperties | undefined>,
      default: undefined,
    },
    rowSelection: {
      type: Boolean,
      default: true,
    },
    rowHeaderAction: {
      type: String as PropType<DataGridRowHeaderAction>,
      default: "select-cells",
    },
    isRowSelectable: {
      type: Function as PropType<((row: DataGridRowNode<Record<string, unknown>>) => boolean) | undefined>,
      default: undefined,
    },
    rowSelectionColumnWidth: {
      type: Number,
      default: DATA_GRID_ROW_SELECTION_DEFAULT_COLUMN_WIDTH,
    },
    resolveSourceRowId: {
      type: Function as PropType<((row: Record<string, unknown>, index: number) => string | number) | undefined>,
      default: undefined,
    },
    rowReorder: {
      type: Object as PropType<DataGridRowReorderOptions>,
      required: true,
    },
    isCellEditable: {
      type: Function as PropType<DataGridCellEditablePredicate<Record<string, unknown>> | undefined>,
      default: undefined,
    },
    viewMode: {
      type: String as PropType<DataGridAppViewMode>,
      default: "table",
    },
    gantt: {
      type: [Boolean, Object] as PropType<DataGridGanttProp | undefined>,
      default: undefined,
    },
    toolbarModules: {
      type: Array as PropType<readonly DataGridAppToolbarModule[]>,
      default: () => [],
    },
    toolbarLayout: {
      type: Object as PropType<DataGridToolbarLayoutProp>,
      default: undefined,
    },
    xlsxExport: {
      type: [Boolean, Object] as PropType<DataGridXlsxExportProp>,
      default: false,
    },
    customOverlays: {
      type: Array as PropType<readonly DataGridTableStageCustomOverlay[] | undefined>,
      default: undefined,
    },
    emptyStateRenderer: {
      type: Function as PropType<DataGridEmptyStateRenderer | undefined>,
      default: undefined,
    },
    emptyStateAlignment: {
      type: String as PropType<DataGridEmptyStateAlignment>,
      default: "content",
    },
    history: {
      type: Object as PropType<DataGridResolvedHistoryOptions>,
      required: true,
    },
    chrome: {
      type: Object as PropType<DataGridResolvedChromeOptions>,
      required: true,
    },
    theme: {
      type: [String, Object] as PropType<DataGridThemeProp>,
      default: "default",
    },
    registerHistoryController: {
      type: Function as PropType<(controller: DataGridHistoryController | null) => void>,
      default: () => undefined,
    },
    registerSavedViewInteractionController: {
      type: Function as PropType<(controller: DataGridSavedViewInteractionController | null) => void>,
      default: () => undefined,
    },
    reportToolbarModules: {
      type: Function as PropType<(modules: readonly DataGridAppToolbarModule[]) => void>,
      default: () => undefined,
    },
    runStructuralRowAction: {
      type: Function as PropType<DataGridStructuralRowActionHandler<Record<string, unknown>> | undefined>,
      default: undefined,
    },
    registerStructuralRowActionRunner: {
      type: Function as PropType<((runner: ((action: DataGridStructuralRowActionId, rowId: string | number) => Promise<boolean>) | null) => void) | undefined>,
      default: () => undefined,
    },
    inspectorPanel: {
      type: Object as PropType<DataGridAppInspectorPanel | null>,
      default: null,
    },
  },
  setup(props) {
    const ganttStage = inject(dataGridGanttStageKey, null)
    const gridChromeStyle = computed<CSSProperties>(() => ({
      "--datagrid-row-divider-size": props.gridLines.bodyRows ? "1px" : "0px",
      "--datagrid-column-divider-size": props.gridLines.bodyColumns ? "1px" : "0px",
      "--datagrid-header-column-divider-size": props.gridLines.headerColumns ? "1px" : "0px",
      "--datagrid-pinned-pane-separator-size": props.gridLines.pinnedSeparators ? "1px" : "0px",
      "--datagrid-app-layout-gap": `${props.chrome.toolbarGap}px`,
      "--datagrid-app-workspace-gap": `${props.chrome.workspaceGap}px`,
      "--datagrid-app-toolbar-gap": props.chrome.density === "compact" ? "10px" : "12px",
      "--datagrid-app-toolbar-group-gap": props.chrome.density === "compact" ? "6px" : "8px",
      "--datagrid-app-toolbar-button-gap": props.chrome.density === "compact" ? "6px" : "8px",
      "--datagrid-app-toolbar-button-height": props.chrome.density === "compact" ? "28px" : "32px",
      "--datagrid-app-toolbar-button-padding-inline": props.chrome.density === "compact" ? "10px" : "12px",
      "--datagrid-app-toolbar-button-font-size": props.chrome.density === "compact" ? "11px" : "12px",
      "--datagrid-app-toolbar-surface-padding-block": props.chrome.density === "compact" ? "8px" : "10px",
      "--datagrid-app-toolbar-surface-padding-inline": props.chrome.density === "compact" ? "10px" : "12px",
    }))
    const gridLinesChromeSignature = computed(() => {
      return [
        props.gridLines.body,
        props.gridLines.header,
        props.gridLines.pinnedSeparators ? "sep:1" : "sep:0",
      ].join("|")
    })

    const rowVersion = ref(0)
    const sortState = ref<SortToggleState[]>(resolveInitialSortState(props.sortModel))
    const pendingColumnMenuSort = ref<ColumnMenuSortRequest | null>(null)
    const gridStatusMessage = ref("")
    let pendingColumnMenuSortFrameId: number | null = null
    let pendingColumnMenuSortRequestId = 0
    let quickFilterDebounceTimer: ReturnType<typeof globalThis.setTimeout> | null = null
    const filterRowDebounceTimers = new Map<string, ReturnType<typeof globalThis.setTimeout>>()
    const filterRowDebounceMs = 300
    const filterModelState = ref<DataGridFilterSnapshot>(cloneFilterModelState(props.filterModel))
    const filterModelStateNormalized = ref(props.filterModelNormalized)
    const filterRowDraftByKey = ref<Record<string, DataGridHeaderFilterDraft>>({})
    const dirtyFilterRowKeys = new Set<string>()
    const columnFilterTextByKey = computed<Record<string, string>>(() => (
      resolveInitialFilterTexts(filterModelState.value)
    ))

    const reportGridStatus = (message: string): void => {
      gridStatusMessage.value = message
      props.reportFillWarning?.(message)
    }

    let lastRowModelVersionKey = ""
    let lastRowModelLoading = props.runtimeRowModel.getSnapshot().loading === true
    let lastRowModelErrorMessage = props.runtimeRowModel.getSnapshot().error?.message ?? ""
    const resolveRowModelVersionKey = () => {
      const snapshot = props.runtimeRowModel.getSnapshot()
      return [
        snapshot.kind,
        snapshot.revision ?? "",
        snapshot.rowCount,
        snapshot.loading ? 1 : 0,
        snapshot.error?.message ?? "",
        snapshot.projection?.recomputeVersion ?? snapshot.projection?.version ?? "",
      ].join("|")
    }

    lastRowModelVersionKey = resolveRowModelVersionKey()

    const unsubscribeRowModel = props.runtimeRowModel.subscribe(() => {
      const nextVersionKey = resolveRowModelVersionKey()
      if (nextVersionKey === lastRowModelVersionKey) {
        return
      }
      lastRowModelVersionKey = nextVersionKey
      const snapshot = props.runtimeRowModel.getSnapshot()
      const nextLoading = snapshot.loading === true
      const nextErrorMessage = snapshot.error?.message ?? ""
      if (!lastRowModelLoading && nextLoading) {
        reportGridStatus("Rows loading")
      } else if (nextErrorMessage && nextErrorMessage !== lastRowModelErrorMessage) {
        reportGridStatus(`Rows failed to load: ${nextErrorMessage}`)
      } else if (lastRowModelLoading && !nextLoading && !nextErrorMessage) {
        reportGridStatus("Rows loaded")
      }
      lastRowModelLoading = nextLoading
      lastRowModelErrorMessage = nextErrorMessage
      rowVersion.value += 1
    })

    onBeforeUnmount(() => {
      unsubscribeRowModel()
      cancelPendingColumnMenuSortFrame()
      cancelPendingQuickFilterDebounce()
      for (const timer of filterRowDebounceTimers.values()) {
        globalThis.clearTimeout(timer)
      }
      filterRowDebounceTimers.clear()
    })

    watch(
      () => props.sortModel,
      nextSortModel => {
        sortState.value = resolveInitialSortState(nextSortModel)
      },
      { deep: true },
    )

    watch(
      () => props.filterModel,
      nextFilterModel => {
        const normalizedCurrentFilterModel = normalizeDataGridAppFilterModel(filterModelState.value, props.appColumns)
        if (!filterModelStateNormalized.value && areFilterModelsEqual(normalizedCurrentFilterModel, nextFilterModel ?? null)) {
          return
        }
        filterModelState.value = cloneFilterModelState(nextFilterModel)
        filterModelStateNormalized.value = props.filterModelNormalized
      },
      { deep: true },
    )

    watch(
      () => props.filterModelNormalized,
      nextNormalized => {
        filterModelStateNormalized.value = nextNormalized
      },
    )

    watch(
      rowVersion,
      () => {
        if (props.filterModel !== undefined) {
          return
        }
        filterModelState.value = cloneFilterModelState(props.runtime.api.rows.getSnapshot().filterModel ?? null)
        filterModelStateNormalized.value = true
      },
      { immediate: true },
    )

    const modeRef = computed(() => props.mode)
    const rowsRef = computed(() => props.rows)
    const totalRuntimeRows = computed(() => {
      void rowVersion.value
      return props.runtime.api.rows.getSnapshot().rowCount
    })
    const visibleColumns = computed(() => props.runtime.columnSnapshot.value.visibleColumns)
    const activeColumnMenu = shallowRef<DataGridActiveColumnMenuState | null>(null)
    const activeColumnMenuLayoutSignature = computed(() => visibleColumns.value.map(column => [
      column.key,
      column.pin,
      column.visible === false ? "hidden" : "visible",
      column.width ?? "",
    ].join(":")).join("|"))
    const openColumnMenu = (
      columnKey: string,
      anchorEl: HTMLElement,
      reason: DataGridColumnMenuOpenReason,
    ): void => {
      activeColumnMenu.value = {
        columnId: columnKey,
        anchorEl,
        reason,
      }
    }
    const closeColumnMenu = (): void => {
      activeColumnMenu.value = null
    }
    const allColumns = computed(() => props.runtime.columnSnapshot.value.columns ?? [])
    const defaultFilterRowDraft = (columnKey: string): DataGridHeaderFilterDraft => {
      const column = allColumns.value.find(candidate => candidate.key === columnKey)
      const dataType = column?.column.dataType?.toLowerCase() ?? "text"
      const numeric = ["number", "integer", "float", "numeric", "currency", "percent"].includes(dataType)
      return { operator: numeric || dataType === "boolean" ? "equals" : "contains", value: "", value2: "" }
    }
    const resolveFilterRowDraft = (columnKey: string): DataGridHeaderFilterDraft => {
      const entry = filterModelState.value.columnFilters[columnKey]
      if (entry?.kind === "predicate") {
        return {
          operator: entry.operator,
          value: entry.value == null ? "" : String(entry.value),
          value2: entry.value2 == null ? "" : String(entry.value2),
        }
      }
      return defaultFilterRowDraft(columnKey)
    }
    watch(
      filterModelState,
      () => {
        const next = { ...filterRowDraftByKey.value }
        for (const column of allColumns.value) {
          if (!dirtyFilterRowKeys.has(column.key)) {
            next[column.key] = resolveFilterRowDraft(column.key)
          }
        }
        filterRowDraftByKey.value = next
      },
      { deep: true, immediate: true },
    )
    const advancedFilterColumns = computed<readonly DataGridAppAdvancedFilterColumnOption[]>(() => {
      return visibleColumns.value
        .filter(column => column.visible !== false)
        .map(column => ({
          key: column.key,
          label: column.column.label ?? column.key,
        }))
    })
    const columnLayoutDraftColumns = computed<readonly DataGridAppColumnLayoutDraftColumn[]>(() => {
      return allColumns.value.map(column => ({
        key: column.key,
        label: column.column.label ?? column.key,
        visible: column.visible !== false,
      }))
    })
    const aggregatableColumns = computed(() => {
      return allColumns.value
        .filter(column => column.column.capabilities?.aggregatable === true)
        .map(column => ({
          key: column.key,
          label: column.column.label ?? column.key,
          allowedOps: resolveAllowedAggregationOps(column.column.dataType),
        }))
    })
    const rowHeightMode = ref(props.rowHeightMode)
    const normalizedBaseRowHeight = computed(() => normalizeBaseRowHeight(props.baseRowHeight))
    const columnLabelByKey = computed(() => {
      const map = new Map<string, string>()
      for (const column of allColumns.value) {
        map.set(column.key, column.column.label ?? column.key)
      }
      return map
    })
    const resolveColumnStatusLabel = (columnKey: string): string => columnLabelByKey.value.get(columnKey) ?? columnKey
    const formatColumnSortStatus = (columnKey: string, direction: "asc" | "desc" | null): string => {
      if (direction === "asc") {
        return `${resolveColumnStatusLabel(columnKey)} sorted ascending`
      }
      if (direction === "desc") {
        return `${resolveColumnStatusLabel(columnKey)} sorted descending`
      }
      return `${resolveColumnStatusLabel(columnKey)} sort cleared`
    }
    const {
      isColumnLayoutPanelOpen,
      columnLayoutPanelItems,
      openColumnLayoutPanel,
      cancelColumnLayoutPanel,
      applyColumnLayoutPanel,
      moveColumnUp,
      moveColumnDown,
      moveColumnToPosition,
      updateColumnVisibility,
    } = useDataGridAppColumnLayoutPanel({
      resolveColumns: () => columnLayoutDraftColumns.value,
      applyColumnLayout: payload => {
        props.runtime.api.columns.setOrder(payload.order)
        for (const [columnKey, visible] of Object.entries(payload.visibilityByKey)) {
          props.runtime.api.columns.setVisibility(columnKey, visible)
        }
      },
    })
    const advancedFilterBuilderRef = shallowRef<UseDataGridAppAdvancedFilterBuilderResult | null>(null)
    const isAdvancedFilterPanelOpen = computed(() => (
      advancedFilterBuilderRef.value?.isAdvancedFilterPanelOpen.value ?? false
    ))
    const advancedFilterDraftClauses = computed(() => (
      advancedFilterBuilderRef.value?.advancedFilterDraftClauses.value ?? []
    ))
    const ensureAdvancedFilterBuilder = async (): Promise<UseDataGridAppAdvancedFilterBuilderResult> => {
      if (advancedFilterBuilderRef.value) {
        return advancedFilterBuilderRef.value
      }
      const { useDataGridAppAdvancedFilterBuilder } = await import("@affino/datagrid-vue/app")
      const builder = useDataGridAppAdvancedFilterBuilder({
        resolveColumns: () => advancedFilterColumns.value,
      })
      builder.hydrateAdvancedFilterClauses(resolveAdvancedFilterDraftClausesFromFilterModel(filterModelState.value))
      advancedFilterBuilderRef.value = builder
      return builder
    }
    const hydrateAdvancedFilterClauses = (clauses: Parameters<UseDataGridAppAdvancedFilterBuilderResult["hydrateAdvancedFilterClauses"]>[0]): void => {
      advancedFilterBuilderRef.value?.hydrateAdvancedFilterClauses(clauses)
    }
    const openAdvancedFilterPanel = async (): Promise<void> => {
      const builder = await ensureAdvancedFilterBuilder()
      builder.openAdvancedFilterPanel()
    }
    const addAdvancedFilterClause = async (): Promise<void> => {
      const existingBuilder = advancedFilterBuilderRef.value
      if (existingBuilder) {
        existingBuilder.addAdvancedFilterClause()
        return
      }
      const builder = await ensureAdvancedFilterBuilder()
      builder.addAdvancedFilterClause()
    }
    const removeAdvancedFilterClause = async (clauseId: number): Promise<void> => {
      const existingBuilder = advancedFilterBuilderRef.value
      if (existingBuilder) {
        existingBuilder.removeAdvancedFilterClause(clauseId)
        return
      }
      const builder = await ensureAdvancedFilterBuilder()
      builder.removeAdvancedFilterClause(clauseId)
    }
    const updateAdvancedFilterClause = async (patch: Parameters<UseDataGridAppAdvancedFilterBuilderResult["updateAdvancedFilterClause"]>[0]): Promise<void> => {
      const existingBuilder = advancedFilterBuilderRef.value
      if (existingBuilder) {
        existingBuilder.updateAdvancedFilterClause(patch)
        return
      }
      const builder = await ensureAdvancedFilterBuilder()
      builder.updateAdvancedFilterClause(patch)
    }
    const cancelAdvancedFilterPanel = (): void => {
      advancedFilterBuilderRef.value?.cancelAdvancedFilterPanel()
    }
    const commitAdvancedFilterPanelDraft = (): DataGridAdvancedExpressionEntry | null => {
      const builder = advancedFilterBuilderRef.value
      if (!builder) {
        return null
      }
      builder.applyAdvancedFilterPanel()
      return builder.appliedAdvancedFilterExpression.value
    }
    const clearAdvancedFilterPanel = (): void => {
      advancedFilterBuilderRef.value?.clearAdvancedFilterPanel()
    }
    const isAggregationsPanelOpen = ref(false)
    const aggregationDraftModel = ref<DataGridAggregationModel<Record<string, unknown>> | null>(null)
    const aggregationGroupingEnabled = computed(() => Boolean(props.groupBy?.fields?.length))
    const currentAggregationModel = computed<DataGridAggregationModel<Record<string, unknown>> | null>(() => {
      void rowVersion.value
      return cloneAggregationModelState(props.runtime.api.rows.getAggregationModel())
    })
    const currentGroupBy = computed<DataGridGroupBySpec | null>(() => {
      void rowVersion.value
      return cloneGroupBySpec(props.runtime.api.rows.getSnapshot().groupBy)
    })
    const groupedColumnVisibilityBeforeHide = new Map<string, boolean>()
    const resolveGroupTreeColumnKey = (groupBy: DataGridGroupBySpec | null): string | null => {
      if (!groupBy?.fields.length) {
        return null
      }
      const groupedFields = new Set(groupBy.fields)
      const snapshot = props.runtime.api.columns.getSnapshot()
      const initiallyVisibleColumns = snapshot.columns.filter(column => (
        groupedColumnVisibilityBeforeHide.get(column.key) ?? column.visible
      ))
      const ungroupedColumns = initiallyVisibleColumns.filter(column => !groupedFields.has(column.key))
      return initiallyVisibleColumns.find(column => typeof (
        column.column as typeof column.column & { groupCellRenderer?: unknown }
      ).groupCellRenderer === "function")?.key
        ?? ungroupedColumns[0]?.key
        ?? initiallyVisibleColumns[0]?.key
        ?? null
    }
    const syncGroupedColumnVisibility = (groupBy: DataGridGroupBySpec | null): void => {
      const groupedFields = new Set(groupBy?.fields ?? [])
      const treeColumnKey = resolveGroupTreeColumnKey(groupBy)
      const suppressedColumns = new Set([...groupedFields].filter(columnKey => columnKey !== treeColumnKey))
      const hierarchy = props.groupingPresentation?.hierarchyColumn
      if (
        groupBy?.fields.length
        && props.groupingPresentation?.display === "hierarchy-column"
        && hierarchy?.hideLeafSourceColumn === true
        && hierarchy.leafColumnId
        && hierarchy.leafColumnId !== treeColumnKey
      ) {
        suppressedColumns.add(hierarchy.leafColumnId)
      }
      for (const [columnKey, wasVisible] of groupedColumnVisibilityBeforeHide) {
        if (suppressedColumns.has(columnKey)) {
          continue
        }
        props.runtime.api.columns.setVisibility(columnKey, wasVisible)
        groupedColumnVisibilityBeforeHide.delete(columnKey)
      }
      for (const columnKey of suppressedColumns) {
        if (!groupedColumnVisibilityBeforeHide.has(columnKey)) {
          const column = props.runtime.api.columns.get(columnKey)
          if (!column) {
            continue
          }
          groupedColumnVisibilityBeforeHide.set(columnKey, column.visible)
        }
        const shouldBeVisible = false
        if (props.runtime.api.columns.get(columnKey)?.visible !== shouldBeVisible) {
          props.runtime.api.columns.setVisibility(columnKey, shouldBeVisible)
        }
      }
      if (treeColumnKey) {
        const columnsApi = props.runtime.api.columns as typeof props.runtime.api.columns & DataGridProjectedColumnsApi
        const snapshot = props.runtime.api.columns.getSnapshot()
        const centerOrder = snapshot.zoneOrder.center ?? snapshot.centerColumns.map(column => column.key)
        const treeColumn = snapshot.byKey[treeColumnKey]
        if (treeColumn?.pin !== "none") {
          columnsApi.setPin(treeColumnKey, "none")
        }
        if (centerOrder[0] !== treeColumnKey) {
          props.runtime.api.columns.setOrder([treeColumnKey, ...snapshot.order.filter(key => key !== treeColumnKey)])
          columnsApi.setZoneOrder?.("center", [treeColumnKey, ...centerOrder.filter(key => key !== treeColumnKey)])
        }
      }
    }
    watch([currentGroupBy, allColumns, () => props.groupingPresentation], ([groupBy]) => syncGroupedColumnVisibility(groupBy), {
      immediate: true,
      flush: "post",
    })
    const firstColumnKey = computed<string>(() => (
      resolveGroupTreeColumnKey(currentGroupBy.value)
      ?? visibleColumns.value[0]?.key
      ?? "name"
    ))
    const groupByToolbarLevels = computed(() => (currentGroupBy.value?.fields ?? []).map(key => {
      const column = allColumns.value.find(candidate => candidate.key === key)
      return { key, label: String(column?.column.label ?? key) }
    }))
    const removeGroupByField = (columnKey: string): void => {
      const current = currentGroupBy.value
      if (!current) return
      const fields = current.fields.filter(field => field !== columnKey)
      props.runtime.api.rows.setGroupBy(fields.length > 0
        ? { fields, expandedByDefault: current.expandedByDefault }
        : null)
    }
    const defaultGroupingAggregationModelKey = ref<string | null>(null)
    watch(
      [currentGroupBy, currentAggregationModel],
      ([groupBy, aggregationModel]) => {
        const currentModelKey = aggregationModel ? JSON.stringify(aggregationModel) : null
        if (!groupBy) {
          if (defaultGroupingAggregationModelKey.value && currentModelKey === defaultGroupingAggregationModelKey.value) {
            props.runtime.api.rows.setAggregationModel(null)
          }
          defaultGroupingAggregationModelKey.value = null
          return
        }
        if (aggregationModel && currentModelKey !== defaultGroupingAggregationModelKey.value) {
          return
        }
        const numericColumns = allColumns.value.filter(column => (
          column.column.dataType === "number"
          || column.column.dataType === "currency"
          || column.column.dataType === "percent"
        ))
        if (numericColumns.length === 0) {
          return
        }
        const nextModel: DataGridAggregationModel<Record<string, unknown>> = {
          columns: numericColumns.map(column => ({
            key: column.key,
            field: column.column.field ?? column.key,
            op: "sum",
          })),
        }
        const nextModelKey = JSON.stringify(nextModel)
        defaultGroupingAggregationModelKey.value = nextModelKey
        if (currentModelKey !== nextModelKey) {
          props.runtime.api.rows.setAggregationModel(nextModel)
        }
      },
      { immediate: true },
    )
    const aggregationPanelItems = computed<readonly DataGridAggregationPanelItem[]>(() => {
      const enabledByKey = new Map<string, DataGridAggOp>(
        (aggregationDraftModel.value?.columns ?? []).map(column => [column.key, column.op]),
      )
      return aggregatableColumns.value.map(column => {
        const firstAllowedOp = column.allowedOps[0] ?? "count"
        const currentOp = enabledByKey.get(column.key)
        const normalizedOp = currentOp && column.allowedOps.includes(currentOp) ? currentOp : firstAllowedOp
        return {
          key: column.key,
          label: column.label,
          enabled: enabledByKey.has(column.key),
          op: normalizedOp,
          allowedOps: column.allowedOps,
        }
      })
    })
    const aggregationBasis = computed<"filtered" | "source">(() => {
      return aggregationDraftModel.value?.basis === "source" ? "source" : "filtered"
    })

    watch(
      currentAggregationModel,
      nextModel => {
        if (isAggregationsPanelOpen.value) {
          return
        }
        aggregationDraftModel.value = cloneAggregationModelState(nextModel)
      },
      { immediate: true, deep: true },
    )

    watch(
      () => props.rowHeightMode,
      nextMode => {
        rowHeightMode.value = nextMode
      },
    )

    const isColumnFilterActive = (columnKey: string): boolean => {
      const entry = filterModelState.value.columnFilters?.[columnKey]
      if (entry && (entry.kind !== "valueSet" || entry.tokens.length > 0)) {
        return true
      }
      const expression = filterModelState.value.advancedExpression
      const expressionHasColumn = (node: DataGridAdvancedExpressionEntry): boolean => {
        if (node.kind === "condition") return node.key === columnKey || node.field === columnKey
        if (node.kind === "not") return expressionHasColumn(node.child)
        return node.children.some(expressionHasColumn)
      }
      return expression ? expressionHasColumn(expression) : false
    }

    const resolveCurrentValueFilterTokens = (columnKey: string): readonly string[] => {
      const entry = filterModelState.value.columnFilters?.[columnKey]
      if (!entry || entry.kind !== "valueSet") {
        return []
      }
      return entry.tokens.map(token => normalizeColumnMenuToken(String(token ?? "")))
    }

    const resolveColumnMenuValueEntries = (columnKey: string, search?: string): DataGridColumnMenuValueEntriesResult => {
      const normalizedSearch = search?.trim() ?? ""
      const histogramLimit = props.runtime.api.rows.getSnapshot().kind === "server"
        ? props.columnMenu.maxFilterValues
        : undefined
      return props.runtime.api.columns.getHistogram(columnKey, {
        ignoreSelfFilter: true,
        orderBy: "valueAsc",
        ...(normalizedSearch.length > 0 ? { search: normalizedSearch } : {}),
        ...(typeof histogramLimit === "number" ? { limit: histogramLimit } : {}),
      })
    }

    const resolveColumnMenuItems = (columnKey: string) => {
      return resolveDataGridColumnMenuItems(props.columnMenu, columnKey)
    }

    const resolveColumnMenuDisabledItems = (columnKey: string) => {
      return resolveDataGridColumnMenuDisabledItems(props.columnMenu, columnKey)
    }

    const resolveColumnMenuDisabledReasons = (columnKey: string) => {
      return resolveDataGridColumnMenuDisabledReasons(props.columnMenu, columnKey)
    }

    const resolveColumnMenuLabels = (columnKey: string) => {
      return resolveDataGridColumnMenuLabels(props.columnMenu, columnKey)
    }

    const resolveColumnMenuActionOptions = (columnKey: string) => {
      return resolveDataGridColumnMenuActionOptions(props.columnMenu, columnKey)
    }

    const resolveColumnMenuCustomItems = (columnKey: string) => {
      return resolveDataGridColumnMenuCustomItems(props.columnMenu, columnKey)
    }

    watch(activeColumnMenuLayoutSignature, () => {
      if (activeColumnMenu.value) {
        closeColumnMenu()
      }
    })

    watch(() => props.viewMode, () => {
      closeColumnMenu()
    })

    const resolveColumnGroupOrder = (columnKey: string): number | null => {
      const index = currentGroupBy.value?.fields.findIndex(field => field === columnKey) ?? -1
      return index >= 0 ? index : null
    }

    const isColumnGrouped = (columnKey: string): boolean => {
      if (resolveColumnGroupOrder(columnKey) !== null) {
        return true
      }
      const groupedFields = currentGroupBy.value?.fields
      if (!groupedFields?.length) {
        return false
      }
      return resolveGroupTreeColumnKey(currentGroupBy.value) === columnKey
    }

    const applySortAndFilter = (
      filterModelInput: DataGridFilterSnapshot = filterModelState.value,
      options?: { filterModelNormalized?: boolean; reapplyIfUnchanged?: boolean },
    ): {
      setSortModelMs: number
      projectionRebuildMs: number
      projectionSortMs: number
      projectionFilterMs: number
      projectionGroupMs: number
      recomputeVersion: number
      rowCount: number
    } => {
      const nextSortModel: readonly DataGridSortState[] = sortState.value.map(entry => ({
        key: entry.key,
        direction: entry.direction,
      }))
      const advancedExpression = filterModelInput.advancedExpression ?? null
      const nextFilterModel = props.advancedFilter.enabled
        ? {
            ...filterModelInput,
            advancedExpression,
          }
        : {
            ...filterModelInput,
            advancedExpression,
          }
      const filterModelInputNormalized = options?.filterModelNormalized
        ?? (filterModelInput === filterModelState.value && filterModelStateNormalized.value)
      const normalizedFilterModel = filterModelInputNormalized
        ? cloneDataGridFilterSnapshot(nextFilterModel)
        : normalizeDataGridAppFilterModel(
            nextFilterModel,
            props.appColumns,
          )

      const setSortStartedAt = resolveDataGridPerfNow()
      const appliedFilterModel = normalizedFilterModel ? pruneFilterModel(normalizedFilterModel) : null
      const currentSnapshot = props.runtime.api.rows.getSnapshot()
      const previousRecomputeVersion = Number(
        currentSnapshot.projection?.recomputeVersion ?? currentSnapshot.projection?.version ?? 0,
      )
      props.runtime.api.rows.setSortAndFilterModel({
        sortModel: nextSortModel,
        filterModel: appliedFilterModel,
      })
      const setSortEndedAt = resolveDataGridPerfNow()
      const snapshot = props.runtime.api.rows.getSnapshot()
      const nextRecomputeVersion = Number(
        snapshot.projection?.recomputeVersion ?? snapshot.projection?.version ?? 0,
      )
      if (
        options?.reapplyIfUnchanged
        && snapshot.kind === "client"
        && nextRecomputeVersion <= previousRecomputeVersion
      ) {
        props.runtime.api.view.reapply()
      }
      const projection = snapshot.projection as {
        recomputeVersion?: number
        performance?: {
          totalTime?: number
          stageTimes?: Partial<Record<string, number>>
        }
      } | null | undefined
      const stageTimes = projection?.performance?.stageTimes ?? {}
      return {
        setSortModelMs: Math.max(0, setSortEndedAt - setSortStartedAt),
        projectionRebuildMs: Number.isFinite(projection?.performance?.totalTime)
          ? Math.max(0, Number(projection?.performance?.totalTime))
          : 0,
        projectionSortMs: Number.isFinite(stageTimes.sort) ? Math.max(0, Number(stageTimes.sort)) : 0,
        projectionFilterMs: Number.isFinite(stageTimes.filter) ? Math.max(0, Number(stageTimes.filter)) : 0,
        projectionGroupMs: Number.isFinite(stageTimes.group) ? Math.max(0, Number(stageTimes.group)) : 0,
        recomputeVersion: Number.isFinite(projection?.recomputeVersion) ? Number(projection?.recomputeVersion) : 0,
        rowCount: snapshot.rowCount,
      }
    }

    const syncAdvancedFilterBuilderFromRuntime = (): void => {
      hydrateAdvancedFilterClauses(resolveAdvancedFilterDraftClausesFromFilterModel(filterModelState.value))
    }

    const effectiveAdvancedExpression = computed<DataGridAdvancedExpressionEntry | null>(() => {
      return filterModelState.value.advancedExpression ?? null
    })
    const activeQuickFilterQuery = computed(() => {
      return typeof filterModelState.value.quickFilter?.query === "string"
        ? filterModelState.value.quickFilter.query.trim()
        : ""
    })
    const quickFilterDraft = ref(activeQuickFilterQuery.value)
    const isQuickFilterDraftDirty = computed(() => quickFilterDraft.value.trim() !== activeQuickFilterQuery.value)
    const defaultQuickFilterColumnKeys = computed(() => resolveDefaultQuickFilterColumnKeys(visibleColumns.value))

    const activeFilterSummaryItems = computed<readonly string[]>(() => {
      const resolveColumnLabel = (columnKey: string): string => columnLabelByKey.value.get(columnKey) ?? columnKey
      const advancedLabels = props.advancedFilter.labels
      const items: string[] = []

      for (const [columnKey, entry] of Object.entries(filterModelState.value.columnFilters ?? {})) {
        if (!entry) {
          continue
        }
        items.push(formatColumnFilterSummary(resolveColumnLabel(columnKey), entry, advancedLabels))
      }

      if (effectiveAdvancedExpression.value) {
        items.push(formatAdvancedSummaryPrefix(
          formatAdvancedExpressionSummary(effectiveAdvancedExpression.value, resolveColumnLabel, advancedLabels),
          advancedLabels,
        ))
      }
      if (activeQuickFilterQuery.value) {
        items.push(`Quick ${activeQuickFilterQuery.value}`)
      }

      return Object.freeze(items)
    })

    const hasActiveFilters = computed(() => activeFilterSummaryItems.value.length > 0)
    const emptyState = computed<DataGridEmptyStateProps | null>(() => {
      void rowVersion.value
      const snapshot = props.runtimeRowModel.getSnapshot()
      if (snapshot.loading || snapshot.error || snapshot.rowCount > 0) {
        return null
      }
      return {
        reason: hasActiveFilters.value ? "filtered" : "no-rows",
        hasActiveFilters: hasActiveFilters.value,
        rowCount: 0,
      }
    })

    const resetAllFilters = (): void => {
      filterModelState.value = createEmptyFilterModel()
      filterModelStateNormalized.value = false
      clearAdvancedFilterPanel()
      applySortAndFilter()
    }

    const buildQuickFilterModel = (value: string): DataGridFilterSnapshot => {
      const nextFilterModel = cloneFilterModelState(filterModelState.value)
      const query = value.trim()
      if (!query) {
        delete nextFilterModel.quickFilter
      } else {
        const currentQuickFilter = nextFilterModel.quickFilter
        const columns = props.quickFilter.columns?.length
          ? props.quickFilter.columns
          : defaultQuickFilterColumnKeys.value
        nextFilterModel.quickFilter = {
          query,
          ...(columns.length ? { columns } : {}),
          mode: props.quickFilter.mode ?? currentQuickFilter?.mode ?? "contains",
        }
      }
      return nextFilterModel
    }

    function cancelPendingQuickFilterDebounce(): void {
      if (quickFilterDebounceTimer === null) {
        return
      }
      globalThis.clearTimeout(quickFilterDebounceTimer)
      quickFilterDebounceTimer = null
    }

    const commitQuickFilterQuery = (value: string): void => {
      const nextFilterModelNormalized = filterModelStateNormalized.value
      const nextFilterModel = buildQuickFilterModel(value)
      filterModelState.value = nextFilterModel
      filterModelStateNormalized.value = nextFilterModelNormalized
      applySortAndFilter(nextFilterModel, { filterModelNormalized: nextFilterModelNormalized })
    }

    const scheduleDebouncedQuickFilterCommit = (): void => {
      cancelPendingQuickFilterDebounce()
      if (!isQuickFilterDraftDirty.value) {
        return
      }
      quickFilterDebounceTimer = globalThis.setTimeout(() => {
        quickFilterDebounceTimer = null
        commitQuickFilterQuery(quickFilterDraft.value)
      }, props.quickFilter.debounceMs)
    }

    const updateQuickFilterQuery = (value: string): void => {
      quickFilterDraft.value = value
      if (props.quickFilter.applyMode === "manual") {
        cancelPendingQuickFilterDebounce()
        return
      }
      if (props.quickFilter.applyMode === "debounce") {
        scheduleDebouncedQuickFilterCommit()
        return
      }
      cancelPendingQuickFilterDebounce()
      commitQuickFilterQuery(value)
    }

    const applyQuickFilterDraft = (): void => {
      cancelPendingQuickFilterDebounce()
      if (!isQuickFilterDraftDirty.value) {
        return
      }
      commitQuickFilterQuery(quickFilterDraft.value)
    }

    const clearQuickFilter = (): void => {
      cancelPendingQuickFilterDebounce()
      const hasCommittedQuickFilter = Boolean(filterModelState.value.quickFilter)
      if (!hasCommittedQuickFilter && !quickFilterDraft.value.trim()) {
        return
      }
      quickFilterDraft.value = ""
      if (hasCommittedQuickFilter) {
        commitQuickFilterQuery("")
      }
    }

    watch(
      activeQuickFilterQuery,
      query => {
        quickFilterDraft.value = query
      },
    )

    watch(
      () => [props.quickFilter.applyMode, props.quickFilter.debounceMs] as const,
      () => {
        cancelPendingQuickFilterDebounce()
      },
    )

    watch(
      filterModelState,
      () => {
        if (!props.advancedFilter.enabled || isAdvancedFilterPanelOpen.value) {
          return
        }
        syncAdvancedFilterBuilderFromRuntime()
      },
      { immediate: true, deep: true },
    )

    const handleOpenAdvancedFilterPanel = (): void => {
      syncAdvancedFilterBuilderFromRuntime()
      void openAdvancedFilterPanel()
    }

    const applyAdvancedFilterPanel = (): void => {
      const advancedExpression = commitAdvancedFilterPanelDraft()
      const nextFilterModel = {
        ...cloneFilterModelState(filterModelState.value),
        columnFilters: {},
        advancedExpression,
      }
      filterModelState.value = nextFilterModel
      filterModelStateNormalized.value = false
      applySortAndFilter(nextFilterModel)
    }

    const toggleSortForColumn = (columnKey: string, additive = false): void => {
      const currentIndex = sortState.value.findIndex(entry => entry.key === columnKey)
      const current = currentIndex >= 0 ? sortState.value[currentIndex] : null

      if (!current) {
        const nextEntry: SortToggleState = { key: columnKey, direction: "asc" }
        sortState.value = additive ? [...sortState.value, nextEntry] : [nextEntry]
        applySortAndFilter()
        reportGridStatus(formatColumnSortStatus(columnKey, "asc"))
        return
      }

      if (current.direction === "asc") {
        const nextEntry: SortToggleState = { key: columnKey, direction: "desc" }
        if (additive) {
          sortState.value = sortState.value.map(entry => (
            entry.key === columnKey ? nextEntry : entry
          ))
        } else {
          sortState.value = [nextEntry]
        }
        applySortAndFilter()
        reportGridStatus(formatColumnSortStatus(columnKey, "desc"))
        return
      }

      sortState.value = additive
        ? sortState.value.filter(entry => entry.key !== columnKey)
        : []
      applySortAndFilter()
      reportGridStatus(formatColumnSortStatus(columnKey, null))
    }

    const sortIndicator = (columnKey: string): string => {
      const currentIndex = sortState.value.findIndex(entry => entry.key === columnKey)
      if (currentIndex < 0) {
        return ""
      }
      const current = sortState.value[currentIndex]
      if (!current) {
        return ""
      }
      const direction = current.direction === "asc" ? "↑" : "↓"
      return sortState.value.length > 1 ? `${direction}${currentIndex + 1}` : direction
    }

    const setColumnFilterText = (columnKey: string, value: string): void => {
      const nextFilterModel = cloneFilterModelState(filterModelState.value)
      const normalizedValue = value.trim()
      if (!normalizedValue) {
        delete nextFilterModel.columnFilters[columnKey]
      } else {
        nextFilterModel.columnFilters[columnKey] = {
          kind: "predicate",
          operator: "contains",
          value: normalizedValue,
          caseSensitive: false,
        }
      }
      filterModelState.value = nextFilterModel
      filterModelStateNormalized.value = false
      applySortAndFilter()
      reportGridStatus(normalizedValue
        ? `${resolveColumnStatusLabel(columnKey)} filtered`
        : `${resolveColumnStatusLabel(columnKey)} filter cleared`)
    }

    const updateFilterRowDraft = (columnKey: string, draft: DataGridHeaderFilterDraft): void => {
      dirtyFilterRowKeys.add(columnKey)
      filterRowDraftByKey.value = { ...filterRowDraftByKey.value, [columnKey]: { ...draft } }
      const pendingTimer = filterRowDebounceTimers.get(columnKey)
      if (pendingTimer !== undefined) {
        globalThis.clearTimeout(pendingTimer)
      }
      filterRowDebounceTimers.set(columnKey, globalThis.setTimeout(() => {
        filterRowDebounceTimers.delete(columnKey)
        applyFilterRowDraft(columnKey)
      }, filterRowDebounceMs))
    }

    const cancelFilterRowDraft = (columnKey: string): void => {
      const pendingTimer = filterRowDebounceTimers.get(columnKey)
      if (pendingTimer !== undefined) {
        globalThis.clearTimeout(pendingTimer)
        filterRowDebounceTimers.delete(columnKey)
      }
      dirtyFilterRowKeys.delete(columnKey)
      filterRowDraftByKey.value = {
        ...filterRowDraftByKey.value,
        [columnKey]: resolveFilterRowDraft(columnKey),
      }
    }

    const applyFilterRowDraft = (columnKey: string): void => {
      const pendingTimer = filterRowDebounceTimers.get(columnKey)
      if (pendingTimer !== undefined) {
        globalThis.clearTimeout(pendingTimer)
        filterRowDebounceTimers.delete(columnKey)
      }
      const column = allColumns.value.find(candidate => candidate.key === columnKey)
      if (!column || column.column.capabilities?.filterable === false) return
      const draft = filterRowDraftByKey.value[columnKey] ?? defaultFilterRowDraft(columnKey)
      if (!draft.operator) {
        const nextFilterModel = cloneFilterModelState(filterModelState.value)
        delete nextFilterModel.columnFilters[columnKey]
        filterModelState.value = nextFilterModel
        filterModelStateNormalized.value = false
        dirtyFilterRowKeys.delete(columnKey)
        applySortAndFilter()
        reportGridStatus(`${resolveColumnStatusLabel(columnKey)} filter cleared`)
        return
      }
      const operandless = ["isEmpty", "notEmpty", "isNull", "notNull"].includes(draft.operator)
      const value = draft.value.trim()
      const value2 = draft.value2.trim()
      const nextFilterModel = cloneFilterModelState(filterModelState.value)
      if (!operandless && (!value || (draft.operator === "between" && !value2))) {
        if (!value && !value2) {
          delete nextFilterModel.columnFilters[columnKey]
          filterModelState.value = nextFilterModel
          filterModelStateNormalized.value = false
          dirtyFilterRowKeys.delete(columnKey)
          applySortAndFilter()
          return
        }
        reportGridStatus("Enter all required filter values")
        return
      }
      const dataType = column?.column.dataType?.toLowerCase() ?? "text"
      const numeric = ["number", "integer", "float", "numeric", "currency", "percent"].includes(dataType)
      const parseValue = (input: string): unknown => numeric ? Number(input) : dataType === "boolean" ? input === "true" : input
      const parsedValue = operandless ? undefined : parseValue(value)
      const parsedValue2 = draft.operator === "between" ? parseValue(value2) : undefined
      if (numeric && [parsedValue, parsedValue2].some(candidate => candidate !== undefined && (typeof candidate !== "number" || !Number.isFinite(candidate)))) {
        reportGridStatus("Enter valid numeric filter values")
        return
      }
      nextFilterModel.columnFilters[columnKey] = {
        kind: "predicate",
        operator: draft.operator as NonNullable<Extract<DataGridColumnFilterEntry, { kind: "predicate" }>["operator"]>,
        ...(parsedValue !== undefined ? { value: parsedValue } : {}),
        ...(parsedValue2 !== undefined ? { value2: parsedValue2 } : {}),
        caseSensitive: false,
      }
      filterModelState.value = nextFilterModel
      filterModelStateNormalized.value = false
      dirtyFilterRowKeys.delete(columnKey)
      applySortAndFilter()
      reportGridStatus(`${resolveColumnStatusLabel(columnKey)} filter applied`)
    }

    const applyRowHeightSettings = (): void => {
      props.runtime.api.view.setRowHeightMode(rowHeightMode.value)
      props.runtime.api.view.setBaseRowHeight(normalizedBaseRowHeight.value)
    }

    const openAggregationsPanel = (): void => {
      aggregationDraftModel.value = cloneAggregationModelState(currentAggregationModel.value)
      isAggregationsPanelOpen.value = true
    }

    const cancelAggregationsPanel = (): void => {
      aggregationDraftModel.value = cloneAggregationModelState(currentAggregationModel.value)
      isAggregationsPanelOpen.value = false
    }

    watch(
      aggregationGroupingEnabled,
      enabled => {
        if (enabled) {
          return
        }
        cancelAggregationsPanel()
      },
      { immediate: true },
    )

    const clearAggregationsPanel = (): void => {
      aggregationDraftModel.value = null
    }

    const updateAggregationBasis = (basis: "filtered" | "source"): void => {
      aggregationDraftModel.value = {
        basis,
        columns: aggregationDraftModel.value?.columns ?? [],
      }
    }

    const toggleAggregationColumn = (key: string, enabled: boolean): void => {
      const column = aggregatableColumns.value.find(candidate => candidate.key === key)
      if (!column) {
        return
      }
      const existingColumns = aggregationDraftModel.value?.columns ?? []
      if (!enabled) {
        const nextColumns = existingColumns.filter(candidate => candidate.key !== key)
        aggregationDraftModel.value = nextColumns.length > 0
          ? { basis: aggregationBasis.value, columns: nextColumns }
          : null
        return
      }
      const existing = existingColumns.find(candidate => candidate.key === key)
      const nextColumn = existing ?? {
        key,
        op: column.allowedOps[0] ?? "count",
      }
      aggregationDraftModel.value = {
        basis: aggregationBasis.value,
        columns: [
          ...existingColumns.filter(candidate => candidate.key !== key),
          nextColumn,
        ],
      }
    }

    const updateAggregationOp = (key: string, op: string): void => {
      const column = aggregatableColumns.value.find(candidate => candidate.key === key)
      if (!column || !column.allowedOps.includes(op as DataGridAggOp)) {
        return
      }
      const nextColumns = (aggregationDraftModel.value?.columns ?? []).map(candidate => {
        if (candidate.key !== key) {
          return candidate
        }
        return {
          ...candidate,
          op: op as DataGridAggOp,
        }
      })
      aggregationDraftModel.value = {
        basis: aggregationBasis.value,
        columns: nextColumns,
      }
    }

    const applyAggregationsPanel = (): void => {
      const nextModel = aggregationDraftModel.value && aggregationDraftModel.value.columns.length > 0
        ? aggregationDraftModel.value
        : null
      props.runtime.api.rows.setAggregationModel(nextModel)
      aggregationDraftModel.value = cloneAggregationModelState(nextModel)
      isAggregationsPanelOpen.value = false
    }

    const resolveColumnMenuSortDirection = (columnKey: string): "asc" | "desc" | null => {
      return sortState.value.find(entry => entry.key === columnKey)?.direction ?? null
    }

    function cancelPendingColumnMenuSortFrame(): void {
      cancelDataGridAnimationFrame(pendingColumnMenuSortFrameId)
      pendingColumnMenuSortFrameId = null
    }

    const runDeferredColumnMenuSort = (
      requestId: number,
      request: ColumnMenuSortRequest,
      handlerStartMs: number,
      handlerEndMs: number,
      scheduledAtMs: number,
    ): void => {
      pendingColumnMenuSortFrameId = null
      if (requestId !== pendingColumnMenuSortRequestId) {
        return
      }
      const applyStartMs = resolveDataGridPerfNow()
      sortState.value = request.nextSortState
      const projectionTiming = applySortAndFilter()
      const applyEndMs = resolveDataGridPerfNow()
      const setSortModelMs = projectionTiming.setSortModelMs
      const slowSort = setSortModelMs > DATA_GRID_SLOW_SORT_THRESHOLD_MS

      recordDataGridDefaultRendererPerf({
        scope: "columnMenuSortApply",
        ts: Date.now(),
        totalMs: Math.max(0, applyEndMs - handlerStartMs),
        columnKey: request.columnKey,
        direction: request.direction ?? "clear",
        handlerMs: Math.max(0, handlerEndMs - handlerStartMs),
        scheduleDelayMs: Math.max(0, applyStartMs - scheduledAtMs),
        handlerToApplyStartMs: Math.max(0, applyStartMs - handlerStartMs),
        setSortModelMs,
        projectionRebuildMs: projectionTiming.projectionRebuildMs,
        projectionSortMs: projectionTiming.projectionSortMs,
        projectionFilterMs: projectionTiming.projectionFilterMs,
        projectionGroupMs: projectionTiming.projectionGroupMs,
        recomputeVersion: projectionTiming.recomputeVersion,
        rowCount: projectionTiming.rowCount,
        slowSort: slowSort ? 1 : 0,
        thresholdMs: DATA_GRID_SLOW_SORT_THRESHOLD_MS,
        applyStartMs,
        setSortModelEndMs: applyEndMs,
      })

      if (!slowSort) {
        reportGridStatus(formatColumnSortStatus(request.columnKey, request.direction))
        pendingColumnMenuSort.value = null
        return
      }
      reportGridStatus(formatColumnSortStatus(request.columnKey, request.direction))
      pendingColumnMenuSortFrameId = requestDataGridAnimationFrame(() => {
        pendingColumnMenuSortFrameId = null
        if (requestId === pendingColumnMenuSortRequestId) {
          pendingColumnMenuSort.value = null
        }
      })
    }

    const scheduleColumnMenuSortApply = (
      request: ColumnMenuSortRequest,
      handlerStartMs: number,
      handlerEndMs: number,
    ): void => {
      cancelPendingColumnMenuSortFrame()
      const requestId = ++pendingColumnMenuSortRequestId
      const scheduledAtMs = resolveDataGridPerfNow()
      pendingColumnMenuSort.value = request
      pendingColumnMenuSortFrameId = requestDataGridAnimationFrame(() => {
        pendingColumnMenuSortFrameId = requestDataGridAnimationFrame(() => {
          runDeferredColumnMenuSort(requestId, request, handlerStartMs, handlerEndMs, scheduledAtMs)
        })
      })
    }

    const applyColumnMenuSort = (columnKey: string, direction: "asc" | "desc" | null): void => {
      const handlerStartMs = resolveDataGridPerfNow()
      const targetColumn = visibleColumns.value.find(column => column.key === columnKey)
      if (!targetColumn || targetColumn.column.capabilities?.sortable === false) {
        return
      }
      const nextSortState = direction === null
        ? sortState.value.filter(entry => entry.key !== columnKey)
        : [{ key: columnKey, direction }]
      const handlerEndMs = resolveDataGridPerfNow()
      const unchangedSortState = areSortToggleStatesEqual(sortState.value, nextSortState)
      recordDataGridDefaultRendererPerf({
        scope: "columnMenuSortRequest",
        ts: Date.now(),
        totalMs: Math.max(0, handlerEndMs - handlerStartMs),
        columnKey,
        direction: direction ?? "clear",
        handlerStartMs,
        handlerEndMs,
        unchangedSortState: unchangedSortState ? 1 : 0,
      })
      if (unchangedSortState) {
        reportGridStatus(formatColumnSortStatus(columnKey, direction))
        pendingColumnMenuSort.value = null
        return
      }
      scheduleColumnMenuSortApply({ columnKey, direction, nextSortState }, handlerStartMs, handlerEndMs)
    }

    const applyColumnMenuPin = (columnKey: string, pin: DataGridColumnPin): void => {
      props.runtime.api.columns.setPin(columnKey, pin)
    }

    const applyColumnMenuGroupBy = (columnKey: string, grouped: boolean): void => {
      const current = currentGroupBy.value
      const nextFields = grouped
        ? Array.from(new Set([...(current?.fields ?? []), columnKey]))
        : []
      if (grouped && !current?.fields.includes(columnKey)) {
        const columnsApi = props.runtime.api.columns as typeof props.runtime.api.columns & DataGridProjectedColumnsApi
        const snapshot = props.runtime.api.columns.getSnapshot()
        columnsApi.setPin(columnKey, "none")
        const centerOrder = snapshot.zoneOrder.center ?? snapshot.centerColumns.map(column => column.key)
        props.runtime.api.columns.setOrder([columnKey, ...snapshot.order.filter(key => key !== columnKey)])
        columnsApi.setZoneOrder?.("center", [columnKey, ...centerOrder.filter(key => key !== columnKey)])
      }
      if (nextFields.length === 0) {
        props.runtime.api.rows.setGroupBy(null)
        return
      }

      props.runtime.api.rows.setGroupBy({
        fields: nextFields,
        expandedByDefault: false,
      })

      // The tree column is normalized to the first center column by the
      // grouped-column watcher. Scroll the actual center scroll owner after
      // that layout has committed; the runtime API's column target is not
      // region-aware and can include pinned widths in its offset.
      void nextTick(() => {
        requestDataGridAnimationFrame(() => {
          const stage = stageHostRef.value
          const horizontalViewport = stage?.querySelector<HTMLElement>(
            '[data-datagrid-scroll-owner="center-horizontal"]',
          ) ?? stage?.querySelector<HTMLElement>(".grid-body-viewport")
          if (horizontalViewport) {
            horizontalViewport.scrollLeft = 0
          }
        })
      })

      // Keep the newly added grouping level collapsed while opening the
      // already-existing levels so the user can see the new hierarchy.
      for (let level = 0; level < nextFields.length - 1; level += 1) {
        const rowCount = props.runtime.api.rows.getSnapshot().rowCount
        const groupKeys = new Set<string>()
        for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
          const row = props.runtime.getBodyRowAtIndex(rowIndex)
          if (row?.kind === "group" && row.groupMeta?.level === level && row.groupMeta.groupKey) {
            groupKeys.add(row.groupMeta.groupKey)
          }
        }
        for (const groupKey of groupKeys) {
          props.runtime.api.rows.expandGroup(groupKey)
        }
      }
    }

    const applyColumnMenuFilter = (columnKey: string, tokens: readonly string[]): void => {
      const nextFilterModelNormalized = filterModelStateNormalized.value
      const normalizedTokens = Array.from(new Set(
        tokens
          .map(token => normalizeColumnMenuToken(String(token ?? "")))
          .filter(token => token.length > 0),
      ))
      if (normalizedTokens.length === 0) {
        clearColumnMenuFilter(columnKey)
        return
      }
      const nextFilterModel = cloneFilterModelState(filterModelState.value)
      nextFilterModel.columnFilters[columnKey] = {
        kind: "valueSet",
        tokens: normalizedTokens,
      }
      filterModelState.value = nextFilterModel
      filterModelStateNormalized.value = nextFilterModelNormalized
      applySortAndFilter(nextFilterModel, {
        filterModelNormalized: nextFilterModelNormalized,
        reapplyIfUnchanged: true,
      })
    }

    const clearColumnMenuFilter = (columnKey: string): void => {
      const nextFilterModelNormalized = filterModelStateNormalized.value
      const nextFilterModel = cloneFilterModelState(filterModelState.value)
      delete nextFilterModel.columnFilters[columnKey]
      filterModelState.value = nextFilterModel
      filterModelStateNormalized.value = nextFilterModelNormalized
      applySortAndFilter(nextFilterModel, { filterModelNormalized: nextFilterModelNormalized })
    }

    const resolveColumnMenuCondition = (columnKey: string): { operator: string; formula?: string; formula2?: string } | null => {
      const expression = filterModelState.value.advancedExpression
      const findLastCondition = (
        entry: DataGridAdvancedExpressionEntry,
      ): Extract<DataGridAdvancedExpressionEntry, { kind: "condition" }> | null => {
        if (entry.kind === "condition") return entry.key === columnKey ? entry : null
        if (entry.kind === "not") return findLastCondition(entry.child)
        for (let index = entry.children.length - 1; index >= 0; index -= 1) {
          const matchingChildCondition = findLastCondition(entry.children[index]!)
          if (matchingChildCondition) {
            return matchingChildCondition
          }
        }
        return null
      }
      const matchingCondition = expression ? findLastCondition(expression) : null
      return matchingCondition
        ? {
            operator: matchingCondition.operator,
            ...(matchingCondition.value !== undefined ? { formula: String(matchingCondition.value) } : {}),
            ...(matchingCondition.value2 !== undefined ? { formula2: String(matchingCondition.value2) } : {}),
          }
        : null
    }

    const applyColumnMenuCondition = (
      columnKey: string,
      condition: { operator: string; formula?: string; formula2?: string },
    ): void => {
      const column = allColumns.value.find(candidate => candidate.key === columnKey)
      if (!column) return
      const dataType = column.column.dataType?.toLowerCase() ?? "text"
      const type = ["number", "integer", "float", "numeric", "currency", "percent"].includes(dataType)
        ? "number"
        : dataType === "date" || dataType === "datetime"
          ? "date"
          : dataType === "boolean"
            ? "boolean"
            : "text"
      const operator = condition.operator
      const operandlessOperators = new Set(["is-empty", "not-empty", "is-null", "not-null", "is-true", "is-false"])
      const formula = condition.formula?.trim() ?? ""
      const formula2 = condition.formula2?.trim() ?? ""
      if (!operandlessOperators.has(operator) && !formula) return
      if (operator === "between" && !formula2) return
      const parseOperand = (input: string): unknown => {
        if (operator === "in") {
          return input.split(",").map(value => value.trim()).filter(Boolean).map(value =>
            type === "number" ? Number(value) : value,
          )
        }
        return type === "number" ? Number(input) : input
      }
      const value = operandlessOperators.has(operator) ? undefined : parseOperand(formula)
      const value2 = operator === "between" ? parseOperand(formula2) : undefined
      if (type === "number" && !operandlessOperators.has(operator)) {
        const values = operator === "in" ? value as number[] : [value, ...(value2 === undefined ? [] : [value2])]
        if (values.some(candidate => typeof candidate !== "number" || !Number.isFinite(candidate))) return
      }
      const nextCondition: DataGridAdvancedExpressionEntry = {
        kind: "condition",
        key: columnKey,
        type,
        operator,
        value,
        ...(value2 !== undefined ? { value2 } : {}),
      }

      const currentExpression = filterModelState.value.advancedExpression
      const replaceForColumn = (
        expression: DataGridAdvancedExpressionEntry,
      ): { expression: DataGridAdvancedExpressionEntry; replaced: boolean } => {
        if (expression.kind === "condition") {
          return expression.key === columnKey
            ? { expression: nextCondition, replaced: true }
            : { expression, replaced: false }
        }
        if (expression.kind === "not") {
          const child = replaceForColumn(expression.child)
          return child.replaced
            ? { expression: { ...expression, child: child.expression }, replaced: true }
            : { expression, replaced: false }
        }
        let replaced = false
        const children = expression.children.map(child => {
          const result = replaceForColumn(child)
          replaced ||= result.replaced
          return result.expression
        })
        return replaced
          ? { expression: { ...expression, children }, replaced: true }
          : { expression, replaced: false }
      }
      const replaced = currentExpression ? replaceForColumn(currentExpression) : null
      const nextExpression = replaced?.replaced
        ? replaced.expression
        : currentExpression
          ? { kind: "group" as const, operator: "and" as const, children: [currentExpression, nextCondition] }
          : nextCondition
      const nextFilterModel = cloneFilterModelState(filterModelState.value)
      nextFilterModel.advancedExpression = nextExpression
      filterModelState.value = nextFilterModel
      filterModelStateNormalized.value = false
      applySortAndFilter(nextFilterModel)
    }

    const clearColumnMenuCondition = (columnKey: string): void => {
      const currentExpression = filterModelState.value.advancedExpression
      if (!currentExpression) return
      const removeForColumn = (
        expression: DataGridAdvancedExpressionEntry,
      ): { expression: DataGridAdvancedExpressionEntry | null; changed: boolean } => {
        if (expression.kind === "condition") {
          return expression.key === columnKey
            ? { expression: null, changed: true }
            : { expression, changed: false }
        }
        if (expression.kind === "not") {
          const child = removeForColumn(expression.child)
          return child.changed
            ? { expression: child.expression ? { ...expression, child: child.expression } : null, changed: true }
            : { expression, changed: false }
        }
        let changed = false
        const children = expression.children.flatMap(child => {
          const result = removeForColumn(child)
          changed ||= result.changed
          return result.expression ? [result.expression] : []
        })
        if (!changed) return { expression, changed: false }
        if (children.length === 0) return { expression: null, changed: true }
        if (children.length === 1) return { expression: children[0]!, changed: true }
        return { expression: { ...expression, children }, changed: true }
      }
      const result = removeForColumn(currentExpression)
      if (!result.changed) return
      const nextFilterModel = cloneFilterModelState(filterModelState.value)
      nextFilterModel.advancedExpression = result.expression
      filterModelState.value = nextFilterModel
      filterModelStateNormalized.value = false
      applySortAndFilter(nextFilterModel)
    }

    const stageHostRef = ref<HTMLElement | null>(null)
    const rowClipboardSourceInstanceId = `datagrid-row-clipboard-${Date.now()}-${Math.random().toString(36).slice(2)}`
    const rowClipboardSourceGridId = rowClipboardSourceInstanceId
    const rowClipboardBuffer = ref<{
      payload: AffinoRowClipboardPayload
      rows: readonly Record<string, unknown>[]
      operation: RowClipboardOperation
      sourceRowIds: readonly string[]
      token: string
      schemaColumnKeys: readonly string[]
    } | null>(null)
    let generatedRowIdentitySequence = 0
    type MenuCoord = { rowIndex: number; columnIndex: number }
    type MenuRange = { startRow: number; endRow: number; startColumn: number; endColumn: number }

    const resolveCurrentSelectionRange = (): MenuRange | null => {
      const snapshot = props.selectionSnapshot.value
      const range = snapshot?.ranges[snapshot.activeRangeIndex] ?? null
      if (!range) {
        return null
      }
      return {
        startRow: range.startRow,
        endRow: range.endRow,
        startColumn: range.startCol,
        endColumn: range.endCol,
      }
    }

    const resolveCurrentCellCoord = (): MenuCoord | null => {
      const activeCell = props.selectionSnapshot.value?.activeCell
      if (!activeCell) {
        return null
      }
      return {
        rowIndex: activeCell.rowIndex,
        columnIndex: activeCell.colIndex,
      }
    }

    const isMultiCellSelection = (
      range: MenuRange | null,
    ): boolean => {
      if (!range) {
        return false
      }
      return range.startRow !== range.endRow || range.startColumn !== range.endColumn
    }

    const isCoordInsideRange = (
      coord: MenuCoord,
      range: MenuRange,
    ): boolean => {
      return coord.rowIndex >= Math.min(range.startRow, range.endRow)
        && coord.rowIndex <= Math.max(range.startRow, range.endRow)
        && coord.columnIndex >= Math.min(range.startColumn, range.endColumn)
        && coord.columnIndex <= Math.max(range.startColumn, range.endColumn)
    }

    const resolveCellCoordFromDataset = (rowId: string, columnKey: string): MenuCoord | null => {
      const rowIndex = props.runtime.resolveBodyRowIndexById(rowId)
      const columnIndex = visibleColumns.value.findIndex(column => column.key === columnKey)
      if (rowIndex < 0 || columnIndex < 0) {
        return null
      }
      return { rowIndex, columnIndex }
    }

    const buildSingleCellSelectionSnapshot = (coord: MenuCoord): import("@affino/datagrid-vue/headless").DataGridSelectionSnapshot => ({
      ranges: [{
        startRow: coord.rowIndex,
        endRow: coord.rowIndex,
        startCol: coord.columnIndex,
        endCol: coord.columnIndex,
        anchor: {
          rowIndex: coord.rowIndex,
          colIndex: coord.columnIndex,
          rowId: props.runtime.getBodyRowAtIndex(coord.rowIndex)?.rowId ?? null,
        },
        focus: {
          rowIndex: coord.rowIndex,
          colIndex: coord.columnIndex,
          rowId: props.runtime.getBodyRowAtIndex(coord.rowIndex)?.rowId ?? null,
        },
        startRowId: props.runtime.getBodyRowAtIndex(coord.rowIndex)?.rowId ?? null,
        endRowId: props.runtime.getBodyRowAtIndex(coord.rowIndex)?.rowId ?? null,
      }],
      activeRangeIndex: 0,
      activeCell: {
        rowIndex: coord.rowIndex,
        colIndex: coord.columnIndex,
        rowId: props.runtime.getBodyRowAtIndex(coord.rowIndex)?.rowId ?? null,
      },
    })

    type CapturedColumnSelectionCoord = {
      rowIndex: number
      rowId: string | number | null
      columnKey: string
    }

    type CapturedColumnSelectionRange = {
      startRow: number
      endRow: number
      startColumnKey: string
      endColumnKey: string
      startRowId: string | number | null
      endRowId: string | number | null
      anchor: CapturedColumnSelectionCoord
      focus: CapturedColumnSelectionCoord
    }

    type CapturedColumnSelectionState = {
      ranges: readonly CapturedColumnSelectionRange[]
      activeRangeIndex: number
      activeCell: CapturedColumnSelectionCoord | null
    }

    const resolveVisibleColumnKeyAtIndex = (
      columnKeys: readonly string[],
      columnIndex: number,
    ): string | null => {
      if (!Number.isFinite(columnIndex)) {
        return null
      }
      const normalizedColumnIndex = Math.trunc(columnIndex)
      return columnKeys[normalizedColumnIndex] ?? null
    }

    const normalizeSelectionRowId = (value: unknown): string | number | null => {
      return typeof value === "string" || typeof value === "number"
        ? value
        : null
    }

    const resolveSelectionColumnKeys = (projectedColumnKeys = visibleColumns.value.map(column => column.key)): string[] => (
      props.rowSelection
        ? ["__datagrid_row_selection__", ...projectedColumnKeys]
        : [...projectedColumnKeys]
    )

    const captureColumnSelectionState = (): CapturedColumnSelectionState | null => {
      const snapshot = props.selectionSnapshot.value
      const columnKeys = resolveSelectionColumnKeys()
      if (!snapshot || columnKeys.length === 0) {
        return null
      }

      const ranges = snapshot.ranges
        .map(range => {
          const startColumnKey = resolveVisibleColumnKeyAtIndex(columnKeys, range.startCol)
          const endColumnKey = resolveVisibleColumnKeyAtIndex(columnKeys, range.endCol)
          if (!startColumnKey || !endColumnKey) {
            return null
          }

          const anchorColumnKey = resolveVisibleColumnKeyAtIndex(columnKeys, range.anchor?.colIndex ?? range.startCol)
            ?? startColumnKey
          const focusColumnKey = resolveVisibleColumnKeyAtIndex(columnKeys, range.focus?.colIndex ?? range.endCol)
            ?? endColumnKey

          return {
            startRow: range.startRow,
            endRow: range.endRow,
            startColumnKey,
            endColumnKey,
            startRowId: normalizeSelectionRowId(range.startRowId),
            endRowId: normalizeSelectionRowId(range.endRowId),
            anchor: {
              rowIndex: range.anchor?.rowIndex ?? range.startRow,
              rowId: normalizeSelectionRowId(range.anchor?.rowId),
              columnKey: anchorColumnKey,
            },
            focus: {
              rowIndex: range.focus?.rowIndex ?? range.endRow,
              rowId: normalizeSelectionRowId(range.focus?.rowId),
              columnKey: focusColumnKey,
            },
          } satisfies CapturedColumnSelectionRange
        })
        .filter((range): range is CapturedColumnSelectionRange => range != null)

      if (ranges.length === 0) {
        return null
      }

      const activeCellColumnKey = snapshot.activeCell
        ? resolveVisibleColumnKeyAtIndex(columnKeys, snapshot.activeCell.colIndex)
        : null

      return {
        ranges,
        activeRangeIndex: Math.max(0, Math.trunc(snapshot.activeRangeIndex ?? 0)),
        activeCell: snapshot.activeCell && activeCellColumnKey
          ? {
              rowIndex: snapshot.activeCell.rowIndex,
              rowId: normalizeSelectionRowId(snapshot.activeCell.rowId),
              columnKey: activeCellColumnKey,
            }
          : null,
      }
    }

    const buildColumnSelectionSnapshotFromCapturedState = (
      captured: CapturedColumnSelectionState,
      projectedColumnKeys: readonly string[] = resolveSelectionColumnKeys(),
    ): import("@affino/datagrid-vue/headless").DataGridSelectionSnapshot | null => {
      const currentColumnKeys = projectedColumnKeys
      if (currentColumnKeys.length === 0) {
        return null
      }

      const ranges: import("@affino/datagrid-vue/headless").DataGridSelectionSnapshot["ranges"] = []
      for (const range of captured.ranges) {
        const startColumnIndex = currentColumnKeys.indexOf(range.startColumnKey)
        const endColumnIndex = currentColumnKeys.indexOf(range.endColumnKey)
        const anchorColumnIndex = currentColumnKeys.indexOf(range.anchor.columnKey)
        const focusColumnIndex = currentColumnKeys.indexOf(range.focus.columnKey)
        if (startColumnIndex < 0 || endColumnIndex < 0 || anchorColumnIndex < 0 || focusColumnIndex < 0) {
          continue
        }
        ranges.push({
          startRow: range.startRow,
          endRow: range.endRow,
          startCol: startColumnIndex,
          endCol: endColumnIndex,
          startRowId: range.startRowId,
          endRowId: range.endRowId,
          anchor: {
            rowIndex: range.anchor.rowIndex,
            colIndex: anchorColumnIndex,
            rowId: range.anchor.rowId,
          },
          focus: {
            rowIndex: range.focus.rowIndex,
            colIndex: focusColumnIndex,
            rowId: range.focus.rowId,
          },
        })
      }

      if (ranges.length === 0) {
        return null
      }

      const activeRangeIndex = Math.min(ranges.length - 1, Math.max(0, captured.activeRangeIndex))
      const fallbackRange = ranges[activeRangeIndex] ?? ranges[0] ?? null
      if (!fallbackRange) {
        return null
      }

      const activeCellColumnIndex = captured.activeCell
        ? currentColumnKeys.indexOf(captured.activeCell.columnKey)
        : -1

      return {
        ranges,
        activeRangeIndex,
        activeCell: activeCellColumnIndex >= 0 && captured.activeCell
          ? {
              rowIndex: captured.activeCell.rowIndex,
              colIndex: activeCellColumnIndex,
              rowId: captured.activeCell.rowId,
            }
          : {
              rowIndex: fallbackRange.focus.rowIndex,
              colIndex: fallbackRange.focus.colIndex,
              rowId: fallbackRange.focus.rowId,
            },
      }
    }

    const restoreColumnInteractionAfterReorder = (
      captured: CapturedColumnSelectionState | null,
      projectedColumnKeys?: readonly string[],
    ): void => {
      const nextSelectionSnapshot = captured
        ? buildColumnSelectionSnapshotFromCapturedState(captured, projectedColumnKeys)
        : null
      if (nextSelectionSnapshot) {
        const activeRange = nextSelectionSnapshot.ranges[nextSelectionSnapshot.activeRangeIndex]
        if (activeRange?.anchor) {
          // The app keeps an explicit anchor beside the runtime snapshot. Keep
          // that coordinate in the same projected order or the body renderer
          // will continue drawing the old cell as the selection anchor.
          props.selectionAnchor.value = {
            rowIndex: activeRange.anchor.rowIndex,
            colIndex: activeRange.anchor.colIndex,
            rowId: normalizeSelectionRowId(activeRange.anchor.rowId),
          }
        }
        props.runtime.api.selection.setSnapshot(nextSelectionSnapshot)
        props.syncSelectionSnapshotFromRuntime()
      }
      scheduleViewportAnchorFocus()
    }

    const resolveFocusedReorderedRowId = (sourceRowIds: readonly string[]): string | null => {
      if (sourceRowIds.length === 0) {
        return null
      }
      const sourceRowIdSet = new Set(sourceRowIds)
      const activeRowId = props.selectionSnapshot.value?.activeCell?.rowId
      if (activeRowId != null) {
        const normalizedActiveRowId = String(activeRowId)
        if (sourceRowIdSet.has(normalizedActiveRowId)) {
          return normalizedActiveRowId
        }
      }
      const activeRange = props.selectionSnapshot.value?.ranges[props.selectionSnapshot.value?.activeRangeIndex ?? 0] ?? null
      const anchorRowId = activeRange?.anchor?.rowId
      if (anchorRowId != null) {
        const normalizedAnchorRowId = String(anchorRowId)
        if (sourceRowIdSet.has(normalizedAnchorRowId)) {
          return normalizedAnchorRowId
        }
      }
      const focusedRowId = props.rowSelectionSnapshot.value?.focusedRow
      if (focusedRowId != null) {
        const normalizedFocusedRowId = String(focusedRowId)
        if (sourceRowIdSet.has(normalizedFocusedRowId)) {
          return normalizedFocusedRowId
        }
      }
      return sourceRowIds[0] ?? null
    }

    const resolveFullRowSelectionEndColumnIndex = (): number => {
      return visibleColumns.value.length - 1 + (
        props.rowSelection && props.runtime.api.rowSelection.hasSupport() ? 1 : 0
      )
    }

    const buildRowIndexSelectionSnapshot = (
      rowIds: readonly string[],
      focusRowId: string,
    ): import("@affino/datagrid-vue/headless").DataGridSelectionSnapshot | null => {
      const lastColumnIndex = resolveFullRowSelectionEndColumnIndex()
      if (rowIds.length === 0 || lastColumnIndex < 0) {
        return null
      }
      const resolvedRows = rowIds
        .map(rowId => ({ rowId, rowIndex: props.runtime.resolveBodyRowIndexById(rowId) }))
        .filter((entry): entry is { rowId: string; rowIndex: number } => entry.rowIndex >= 0)
        .sort((left, right) => left.rowIndex - right.rowIndex)
      if (resolvedRows.length === 0) {
        return null
      }
      const fallbackRow = resolvedRows[0] ?? null
      const focusedRowIndex = props.runtime.resolveBodyRowIndexById(focusRowId)
      const resolvedFocusRow = focusedRowIndex >= 0
        ? { rowId: focusRowId, rowIndex: focusedRowIndex }
        : fallbackRow
      if (!resolvedFocusRow || resolvedFocusRow.rowIndex < 0) {
        return null
      }
      return {
        ranges: [{
          startRow: resolvedRows[0]?.rowIndex ?? resolvedFocusRow.rowIndex,
          endRow: resolvedRows[resolvedRows.length - 1]?.rowIndex ?? resolvedFocusRow.rowIndex,
          startCol: 0,
          endCol: lastColumnIndex,
          anchor: {
            rowIndex: resolvedFocusRow.rowIndex,
            colIndex: 0,
            rowId: resolvedFocusRow.rowId,
          },
          focus: {
            rowIndex: resolvedFocusRow.rowIndex,
            colIndex: 0,
            rowId: resolvedFocusRow.rowId,
          },
          startRowId: resolvedRows[0]?.rowId ?? resolvedFocusRow.rowId,
          endRowId: resolvedRows[resolvedRows.length - 1]?.rowId ?? resolvedFocusRow.rowId,
        }],
        activeRangeIndex: 0,
        activeCell: {
          rowIndex: resolvedFocusRow.rowIndex,
          colIndex: 0,
          rowId: resolvedFocusRow.rowId,
        },
      }
    }

    const scheduleViewportAnchorFocus = (): void => {
      const focusViewport = (): boolean => {
        const viewport = stageHostRef.value?.querySelector<HTMLElement>(".grid-body-viewport")
        if (!viewport) {
          return false
        }
        try {
          viewport.focus({ preventScroll: true })
        }
        catch {
          viewport.focus()
        }
        return document.activeElement === viewport
      }

      if (focusViewport()) {
        return
      }

      const runAttempt = (attempt: number): void => {
        void nextTick(() => {
          if (focusViewport() || attempt >= 3) {
            return
          }
          if (typeof window !== "undefined") {
            window.requestAnimationFrame(() => {
              runAttempt(attempt + 1)
            })
            return
          }
          runAttempt(attempt + 1)
        })
      }

      runAttempt(0)
    }

    const restoreRowInteractionAfterReorder = (sourceRowIds: readonly string[]): void => {
      const focusRowId = resolveFocusedReorderedRowId(sourceRowIds)
      if (!focusRowId) {
        return
      }
      if (props.runtime.api.rowSelection.hasSupport()) {
        props.runtime.api.rowSelection.setFocusedRow(focusRowId)
        props.syncRowSelectionSnapshotFromRuntime?.()
        props.flushRowSelectionSnapshotUpdates?.()
      }
      const nextSelectionSnapshot = buildRowIndexSelectionSnapshot(sourceRowIds, focusRowId)
      if (nextSelectionSnapshot) {
        props.runtime.api.selection.setSnapshot(nextSelectionSnapshot)
        props.syncSelectionSnapshotFromRuntime()
      }
      scheduleViewportAnchorFocus()
    }

    const resolveRuntimeRowById = (rowId: string | number): import("@affino/datagrid-vue/headless").DataGridRowNode<Record<string, unknown>> | null => {
      const rowCount = props.runtime.api.rows.getCount()
      for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
        const row = props.runtime.api.rows.get(rowIndex)
        if (row && row.rowId === rowId) {
          return row
        }
      }
      return null
    }

    const resolvePlaceholderVisualRowIndex = (rowId: string): number | null => {
      if (!props.placeholderRows.enabled || !props.placeholderRows.createRowAt) {
        return null
      }
      if (resolveRuntimeRowById(rowId)) {
        return null
      }
      const parsedRowIndex = parsePlaceholderRowIndex(rowId)
      if (parsedRowIndex >= props.runtime.api.rows.getCount()) {
        return parsedRowIndex
      }
      const selector = `.datagrid-stage__row-index-cell[data-row-id="${escapeCssAttributeValue(rowId)}"]`
      const rowIndexCell = stageHostRef.value?.querySelector<HTMLElement>(selector)
      const visualRowIndex = Number.parseInt(rowIndexCell?.dataset.rowIndex ?? "", 10)
      if (!Number.isFinite(visualRowIndex)) {
        return null
      }
      const normalizedVisualRowIndex = Math.max(0, Math.trunc(visualRowIndex))
      if (normalizedVisualRowIndex < props.runtime.api.rows.getCount()) {
        return null
      }
      return normalizedVisualRowIndex
    }

    const resolveRowClipboardColumnKeys = (): readonly string[] => {
      return visibleColumns.value
        .filter(column => column.key !== "select")
        .map(column => column.key)
    }

    const isRowClipboardSchemaCompatible = (columnKeys: readonly string[]): boolean => {
      const currentColumnKeys = resolveRowClipboardColumnKeys()
      return columnKeys.length > 0
        && columnKeys.length === currentColumnKeys.length
        && columnKeys.every((columnKey, index) => columnKey === currentColumnKeys[index])
    }

    const buildRowClipboardTsv = (rows: readonly Record<string, unknown>[]): string => {
      const columnKeys = resolveRowClipboardColumnKeys()
      return rows
        .map(row => columnKeys.map(columnKey => serializeClipboardTsvField(row[columnKey])).join("\t"))
        .join("\n")
    }

    const buildRowClipboardHtml = (rows: readonly Record<string, unknown>[]): string => {
      const columnKeys = resolveRowClipboardColumnKeys()
      const body = rows.map(row => (
        `<tr>${columnKeys.map(columnKey => `<td>${escapeHtmlText(row[columnKey])}</td>`).join("")}</tr>`
      )).join("")
      return `<table><tbody>${body}</tbody></table>`
    }

    const createRowClipboardPayload = (
      rows: readonly Record<string, unknown>[],
      operation: RowClipboardOperation,
      sourceRowIds: readonly string[],
      token: string,
      schemaColumnKeys: readonly string[],
    ): AffinoRowClipboardPayload => ({
      kind: ROW_CLIPBOARD_KIND,
      version: ROW_CLIPBOARD_VERSION,
      operation,
      sourceGridId: rowClipboardSourceGridId,
      sourceInstanceId: rowClipboardSourceInstanceId,
      token,
      schema: {
        columnKeys: [...schemaColumnKeys],
      },
      rows: rows.map((row, index) => ({
        rowId: sourceRowIds[index] ?? resolveDataRowId(row) ?? String(index),
        data: cloneRowData(row),
      })),
    })

    const writeRowClipboardPayload = async (payload: AffinoRowClipboardPayload, tsv: string, html: string): Promise<boolean> => {
      const serializedPayload = serializeRowClipboardRows([payload as unknown as Record<string, unknown>])
      const customPayload = serializedPayload?.startsWith("[") && serializedPayload.endsWith("]")
        ? serializedPayload.slice(1, -1)
        : null
      const clipboard = globalThis.navigator?.clipboard as (Clipboard | {
        write?: (items: ClipboardItem[]) => Promise<void>
        writeText?: (payload: string) => Promise<void>
      } | undefined)
      const ClipboardItemCtor = globalThis.ClipboardItem
      if (clipboard?.write && ClipboardItemCtor && customPayload) {
        try {
          await clipboard.write([new ClipboardItemCtor({
            [AFFINO_ROW_CLIPBOARD_MIME]: new Blob([customPayload], { type: AFFINO_ROW_CLIPBOARD_MIME }),
            "text/plain": new Blob([tsv], { type: "text/plain" }),
            "text/html": new Blob([html], { type: "text/html" }),
          })])
          return true
        }
        catch {
          // Fall back to plain text for browsers that reject custom clipboard MIME types.
        }
      }
      return writeClipboardText(tsv)
    }

    const buildRowsFromSpreadsheetMatrix = (matrix: readonly (readonly string[])[]): readonly Record<string, unknown>[] => {
      const columnKeys = resolveRowClipboardColumnKeys()
      if (columnKeys.length === 0) {
        return []
      }
      return matrix
        .filter(row => row.some(value => value !== ""))
        .map(row => columnKeys.reduce<Record<string, unknown>>((result, columnKey, index) => {
          result[columnKey] = row[index] ?? ""
          return result
        }, {}))
    }

    const writeClipboardText = async (payload: string): Promise<boolean> => {
      try {
        if (!globalThis.navigator?.clipboard?.writeText) {
          return false
        }
        await globalThis.navigator.clipboard.writeText(payload)
        return true
      }
      catch {
        return false
      }
    }

    const readClipboardText = async (): Promise<string> => {
      try {
        if (!globalThis.navigator?.clipboard?.readText) {
          return ""
        }
        return await globalThis.navigator.clipboard.readText()
      }
      catch {
        return ""
      }
    }

    const resolveTrustedRowClipboardPayload = (): {
      rows: readonly Record<string, unknown>[]
      operation: RowClipboardOperation
      sourceRowIds: readonly string[]
    } | null => {
      const pending = rowClipboardBuffer.value
      if (!pending || pending.payload.token !== pending.token) {
        return null
      }
      if (pending.payload.sourceInstanceId !== rowClipboardSourceInstanceId) {
        return null
      }
      if (!isRowClipboardSchemaCompatible(pending.schemaColumnKeys)) {
        return null
      }
      return {
        rows: pending.rows.map(row => cloneRowData(row)),
        operation: pending.operation,
        sourceRowIds: [...pending.sourceRowIds],
      }
    }

    const readLegacyJsonRowClipboardRows = (payload: string): readonly Record<string, unknown>[] | null => {
      try {
        const parsed = JSON.parse(payload)
        const rows = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === "object"
            ? [parsed]
            : []
        const normalizedRows = rows
          .filter((value): value is Record<string, unknown> => Boolean(value) && typeof value === "object")
          .map(row => cloneRowData(row))
        return normalizedRows.length > 0 ? normalizedRows : null
      }
      catch {
        return null
      }
    }

    const readSpreadsheetClipboardRows = async (): Promise<readonly Record<string, unknown>[] | null> => {
      const payload = (await readClipboardText()).trimEnd()
      if (!payload) {
        return null
      }
      const legacyRows = readLegacyJsonRowClipboardRows(payload)
      if (legacyRows?.length) {
        return legacyRows
      }
      const rows = buildRowsFromSpreadsheetMatrix(parseClipboardTsv(payload))
      return rows.length > 0 ? rows : null
    }

    const readRowClipboardRows = async (): Promise<{
      rows: readonly Record<string, unknown>[]
      operation: RowClipboardOperation
      sourceRowIds: readonly string[]
      trusted: boolean
    } | null> => {
      const trustedPayload = resolveTrustedRowClipboardPayload()
      if (trustedPayload) {
        return {
          ...trustedPayload,
          trusted: true,
        }
      }
      const spreadsheetRows = await readSpreadsheetClipboardRows()
      return spreadsheetRows?.length
        ? { rows: spreadsheetRows, operation: "copy", sourceRowIds: [], trusted: false }
        : null
    }

    const setRowClipboardRows = async (
      rows: readonly Record<string, unknown>[],
      operation: RowClipboardOperation,
      sourceRowIds: readonly string[] = [],
    ): Promise<boolean> => {
      const clonedRows = rows.map(row => cloneRowData(row))
      const normalizedSourceRowIds = sourceRowIds.map(rowId => String(rowId))
      const token = `row-clipboard-${Date.now()}-${Math.random().toString(36).slice(2)}`
      const schemaColumnKeys = resolveRowClipboardColumnKeys()
      const payload = createRowClipboardPayload(clonedRows, operation, normalizedSourceRowIds, token, schemaColumnKeys)
      rowClipboardBuffer.value = {
        payload,
        rows: clonedRows,
        operation,
        sourceRowIds: normalizedSourceRowIds,
        token,
        schemaColumnKeys,
      }
      await writeRowClipboardPayload(payload, buildRowClipboardTsv(clonedRows), buildRowClipboardHtml(clonedRows))
      return true
    }

    const canInsertRows = (): boolean => props.runtime.api.rows.hasInsertSupport()
    const canMutateRows = (): boolean => props.runtime.api.rows.hasDataMutationSupport()

    const isStructuredSourceRowInput = (candidate: unknown): candidate is Record<string, unknown> => {
      if (!candidate || typeof candidate !== "object") {
        return false
      }
      return (
        "data" in candidate
        || "row" in candidate
        || "kind" in candidate
        || "state" in candidate
        || "sourceIndex" in candidate
        || "originalIndex" in candidate
        || "displayIndex" in candidate
      )
    }

    const resolveDataRowId = (candidate: Record<string, unknown>): string | null => {
      const candidateRecord = candidate as { rowId?: unknown; id?: unknown }
      if (candidateRecord.rowId != null) {
        return String(candidateRecord.rowId)
      }
      if (candidateRecord.id != null) {
        return String(candidateRecord.id)
      }
      return null
    }

    const resolveTypedDataRowId = (candidate: Record<string, unknown>): DataGridRowId | null => {
      const candidateRecord = candidate as { rowId?: unknown; id?: unknown }
      const rowId = candidateRecord.rowId ?? candidateRecord.id
      return typeof rowId === "string" || typeof rowId === "number" ? rowId : null
    }

    const resolveSourceRowTemplateByRowId = (rowId: string): Record<string, unknown> | null => {
      for (const candidate of props.rows) {
        if (!candidate || typeof candidate !== "object") {
          continue
        }
        const record = candidate as Record<string, unknown>
        const candidateRowId = record.rowId != null
          ? String(record.rowId)
          : record.rowKey != null
            ? String(record.rowKey)
            : null
        if (candidateRowId === rowId && isStructuredSourceRowInput(record)) {
          return record
        }
      }
      for (const candidate of props.rows) {
        if (!candidate || typeof candidate !== "object") {
          continue
        }
        const record = candidate as Record<string, unknown>
        if (isStructuredSourceRowInput(record)) {
          return record
        }
      }
      return null
    }

    const createGeneratedRowIdentity = (): string => {
      generatedRowIdentitySequence += 1
      return `datagrid-row-${Date.now()}-${generatedRowIdentitySequence}`
    }

    const cloneRawRowWithFreshIdentity = (row: Record<string, unknown>): Record<string, unknown> => {
      const cloned = cloneRowData(row)
      const nextIdentity = createGeneratedRowIdentity()
      let assignedIdentity = false
      if ("id" in cloned) {
        cloned.id = nextIdentity
        assignedIdentity = true
      }
      if ("rowId" in cloned) {
        cloned.rowId = nextIdentity
        assignedIdentity = true
      }
      if (!assignedIdentity) {
        cloned.id = nextIdentity
      }
      return cloned
    }

    const buildBlankRawRowInput = (row: Record<string, unknown>): Record<string, unknown> => {
      const nextIdentity = createGeneratedRowIdentity()
      const nextRow: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(row)) {
        if (key === "id" || key === "rowId") {
          nextRow[key] = nextIdentity
          continue
        }
        nextRow[key] = typeof value === "number" ? null : ""
      }
      if (!("id" in nextRow) && !("rowId" in nextRow)) {
        nextRow.id = nextIdentity
      }
      return nextRow
    }

    const buildStructuredRowInput = (
      row: Record<string, unknown>,
      template: Record<string, unknown>,
      mode: "clone" | "blank",
    ): Record<string, unknown> => {
      const nextIdentity = createGeneratedRowIdentity()
      const nextData = mode === "clone"
        ? cloneRowData(row)
        : Object.entries(row).reduce<Record<string, unknown>>((result, [key, value]) => {
            result[key] = typeof value === "number" ? null : ""
            return result
          }, {})
      if ("id" in nextData || !("rowId" in nextData) && !("id" in nextData)) {
        nextData.id = nextIdentity
      }
      if ("rowId" in nextData) {
        nextData.rowId = nextIdentity
      }
      if ("rowKey" in nextData) {
        nextData.rowKey = nextIdentity
      }
      const templateState = typeof template.state === "object" && template.state != null
        ? template.state as Record<string, unknown>
        : null
      return {
        kind: template.kind === "group" ? "leaf" : (template.kind ?? "leaf"),
        rowId: nextIdentity,
        rowKey: nextIdentity,
        state: {
          ...(templateState ?? {}),
          selected: false,
          group: false,
          pinned: "none",
          expanded: false,
        },
        data: nextData,
        row: cloneRowData(nextData),
      }
    }

    const cloneRowWithFreshIdentity = (
      row: Record<string, unknown>,
      template: Record<string, unknown> | null = null,
    ): Record<string, unknown> => {
      if (template && isStructuredSourceRowInput(template)) {
        return buildStructuredRowInput(row, template, "clone")
      }
      return cloneRawRowWithFreshIdentity(row)
    }

    const buildInsertedRowInput = (
      row: Record<string, unknown>,
      template: Record<string, unknown> | null = null,
    ): Record<string, unknown> => {
      if (template && isStructuredSourceRowInput(template)) {
        return buildStructuredRowInput(row, template, "blank")
      }
      return buildBlankRawRowInput(row)
    }

    const buildPlaceholderInsertedRowInput = (
      visualRowIndex: number,
      materializedRowCount: number,
      sourceRows: readonly Record<string, unknown>[],
    ): Record<string, unknown> | null => {
      if (!props.placeholderRows.enabled || !props.placeholderRows.createRowAt) {
        return null
      }
      const createdRow = props.placeholderRows.createRowAt({
        visualRowIndex,
        materializedRowCount,
        sourceRows,
        reason: "edit",
      })
      return createdRow ? cloneRowData(createdRow) : null
    }

    const insertPlaceholderRowAtVisualIndex = (
      insertIndex: number,
      ensureMaterializedCount: number,
    ): boolean => {
      if (!canInsertRows()) {
        return false
      }

      const nextSourceRows = readCurrentRuntimeDataRows().map(row => cloneRowData(row))
      let materializedCount = props.runtime.api.rows.getCount()

      while (materializedCount < ensureMaterializedCount) {
        const fillerRow = buildPlaceholderInsertedRowInput(
          materializedCount,
          materializedCount,
          nextSourceRows,
        )
        if (!fillerRow) {
          return false
        }
        const inserted = props.runtime.api.rows.insertDataAt(materializedCount, [fillerRow])
        if (!inserted) {
          return false
        }
        nextSourceRows.push(fillerRow)
        materializedCount += 1
      }

      const safeInsertIndex = Math.max(0, Math.min(materializedCount, Math.trunc(insertIndex)))
      const insertedRow = buildPlaceholderInsertedRowInput(
        safeInsertIndex,
        materializedCount,
        nextSourceRows,
      )
      if (!insertedRow) {
        return false
      }

      return props.runtime.api.rows.insertDataAt(safeInsertIndex, [insertedRow])
    }

    const materializePlaceholderRowsUpTo = (
      ensureMaterializedCount: number,
    ): readonly Record<string, unknown>[] | null => {
      if (!canInsertRows()) {
        return null
      }

      const nextSourceRows = readCurrentRuntimeDataRows().map(row => cloneRowData(row))
      let materializedCount = props.runtime.api.rows.getCount()
      const normalizedCount = Math.max(0, Math.trunc(ensureMaterializedCount))

      while (materializedCount < normalizedCount) {
        const fillerRow = buildPlaceholderInsertedRowInput(
          materializedCount,
          materializedCount,
          nextSourceRows,
        )
        if (!fillerRow) {
          return null
        }
        const inserted = props.runtime.api.rows.insertDataAt(materializedCount, [fillerRow])
        if (!inserted) {
          return null
        }
        nextSourceRows.push(fillerRow)
        materializedCount += 1
      }

      return nextSourceRows
    }

    const resolveSelectedRuntimeRowIds = (targetRowId: string): readonly string[] => {
      const isDeletableRuntimeRowId = (rowId: string): boolean => {
        const rowIndex = props.runtime.resolveBodyRowIndexById(rowId)
        if (rowIndex < 0 || rowIndex >= props.runtime.api.rows.getCount()) {
          return false
        }
        const row = props.runtime.getBodyRowAtIndex(rowIndex)
        return row != null && row.kind !== "group" && !isDataGridPlaceholderSurfaceRow(row)
      }

      const resolveCurrentFullRowRangeRowIds = (): readonly string[] => {
        const selectionRange = resolveCurrentSelectionRange()
        const snapshot = props.selectionSnapshot.value
        const activeSnapshotRange = snapshot?.ranges[snapshot.activeRangeIndex] ?? null
        const lastColumnIndex = resolveFullRowSelectionEndColumnIndex()
        if (!selectionRange || lastColumnIndex < 0) {
          return []
        }
        if (
          parsePlaceholderRowIndex(targetRowId) >= 0
          && activeSnapshotRange?.startRowId === targetRowId
          && activeSnapshotRange.endRowId === targetRowId
        ) {
          return []
        }
        const startColumn = Math.min(selectionRange.startColumn, selectionRange.endColumn)
        const endColumn = Math.max(selectionRange.startColumn, selectionRange.endColumn)
        const lastDataColumnIndex = Math.max(0, visibleColumns.value.length - 1)
        const startRow = Math.min(selectionRange.startRow, selectionRange.endRow)
        const endRow = Math.max(selectionRange.startRow, selectionRange.endRow)
        const targetRuntimeRowIndex = targetRowId.length > 0 ? props.runtime.resolveBodyRowIndexById(targetRowId) : -1
        const targetVisualRowIndex = targetRuntimeRowIndex >= 0
          ? targetRuntimeRowIndex
          : (targetRowId.length > 0 ? resolvePlaceholderVisualRowIndex(targetRowId) ?? -1 : -1)
        if (
          startColumn !== 0
          || (endColumn !== lastColumnIndex && endColumn !== lastDataColumnIndex)
          || (targetRowId.length > 0 && (targetVisualRowIndex < startRow || targetVisualRowIndex > endRow))
        ) {
          return []
        }
        const rangedRowIds: string[] = []
        for (let rowIndex = startRow; rowIndex <= endRow; rowIndex += 1) {
          const row = props.runtime.getBodyRowAtIndex(rowIndex)
          if (!row || row.kind === "group" || row.rowId == null) {
            continue
          }
          const rowId = String(row.rowId)
          if (!isDeletableRuntimeRowId(rowId)) {
            continue
          }
          rangedRowIds.push(rowId)
        }
        return rangedRowIds
      }

      const selectedRowIds = props.rowSelectionSnapshot.value?.selectedRows ?? []
      const normalizedSelected = selectedRowIds
        .map(rowId => String(rowId))
        .filter(rowId => rowId.length > 0 && isDeletableRuntimeRowId(rowId))
      const rangedRowIds = resolveCurrentFullRowRangeRowIds()
      if (rangedRowIds.length > 1) {
        return rangedRowIds
      }
      if (normalizedSelected.length > 0) {
        return normalizedSelected
      }
      if (rangedRowIds.length > 0) {
        return rangedRowIds
      }

      return targetRowId.length > 0 && isDeletableRuntimeRowId(targetRowId) ? [targetRowId] : []
    }

    const resolveTypedDeleteRowIds = (targetRowId: DataGridRowId): readonly DataGridRowId[] => {
      const isDeletable = (rowId: DataGridRowId): boolean => {
        const rowIndex = props.runtime.resolveBodyRowIndexById(rowId)
        const row = rowIndex >= 0 ? props.runtime.getBodyRowAtIndex(rowIndex) : null
        return row != null && row.kind !== "group" && !isDataGridPlaceholderSurfaceRow(row)
      }
      const range = resolveCurrentSelectionRange()
      const lastColumnIndex = resolveFullRowSelectionEndColumnIndex()
      if (range && lastColumnIndex >= 0) {
        const startColumn = Math.min(range.startColumn, range.endColumn)
        const endColumn = Math.max(range.startColumn, range.endColumn)
        const lastDataColumnIndex = Math.max(0, visibleColumns.value.length - 1)
        const startRow = Math.min(range.startRow, range.endRow)
        const endRow = Math.max(range.startRow, range.endRow)
        const targetIndex = props.runtime.resolveBodyRowIndexById(targetRowId)
        const targetVisualIndex = targetIndex >= 0
          ? targetIndex
          : resolvePlaceholderVisualRowIndex(String(targetRowId)) ?? -1
        if (startColumn === 0
          && (endColumn === lastColumnIndex || endColumn === lastDataColumnIndex)
          && targetVisualIndex >= startRow && targetVisualIndex <= endRow) {
          const rangedIds: DataGridRowId[] = []
          for (let index = startRow; index <= endRow; index += 1) {
            const row = props.runtime.getBodyRowAtIndex(index)
            if (row && row.kind !== "group" && !isDataGridPlaceholderSurfaceRow(row) && isDeletable(row.rowId)) {
              rangedIds.push(row.rowId)
            }
          }
          if (rangedIds.length > 0) return rangedIds
        }
      }
      const selected = (props.rowSelectionSnapshot.value?.selectedRows ?? []).filter(isDeletable)
      if (selected.length > 0) return selected
      return isDeletable(targetRowId) ? [targetRowId] : []
    }

    const currentSelectionIncludesPlaceholderRow = (): boolean => {
      const range = resolveCurrentSelectionRange()
      if (range) {
        for (let rowIndex = Math.min(range.startRow, range.endRow); rowIndex <= Math.max(range.startRow, range.endRow); rowIndex += 1) {
          const row = props.runtime.getBodyRowAtIndex(rowIndex)
          if (row && isDataGridPlaceholderSurfaceRow(row)) return true
        }
      }
      const snapshot = props.selectionSnapshot.value
      const activeRange = snapshot?.ranges[snapshot.activeRangeIndex]
      return [activeRange?.startRowId, activeRange?.endRowId, activeRange?.anchor.rowId, activeRange?.focus.rowId]
        .some(id => typeof id === "string" && id.startsWith(PLACEHOLDER_ROW_ID_PREFIX))
    }

    const readCurrentRuntimeDataRows = (): Record<string, unknown>[] => {
      const rows: Record<string, unknown>[] = []
      const rowCount = props.runtime.api.rows.getCount()
      for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
        const row = props.runtime.api.rows.get(rowIndex)
        if (!row || row.kind === "group") {
          continue
        }
        rows.push(row.data)
      }
      return rows
    }

    const resolveExistingRuntimeDataRowIds = (rowIds: readonly string[]): readonly string[] => {
      const existingRowIds = new Set(
        readCurrentRuntimeDataRows()
          .map(row => resolveDataRowId(row))
          .filter((rowId): rowId is string => rowId != null),
      )
      return Array.from(new Set(rowIds.map(rowId => String(rowId)).filter(rowId => existingRowIds.has(rowId))))
    }

    const resolveExistingRuntimeDataRowsByIds = (
      rowIds: readonly string[],
    ): readonly Record<string, unknown>[] => {
      if (rowIds.length === 0) {
        return []
      }
      const rowIdSet = new Set(rowIds.map(rowId => String(rowId)))
      return readCurrentRuntimeDataRows().filter(candidate => {
        const normalized = resolveDataRowId(candidate)
        return normalized != null && rowIdSet.has(normalized)
      })
    }

    const removeRuntimeRows = (rowIds: readonly string[]): boolean => {
      if (!canMutateRows() || rowIds.length === 0) {
        return false
      }
      const rowIdSet = new Set(rowIds)
      const nextRows = readCurrentRuntimeDataRows().filter(candidate => {
        const normalized = resolveDataRowId(candidate)
        return normalized == null || !rowIdSet.has(normalized)
      })
      if (nextRows.length === props.runtime.api.rows.getCount()) {
        return false
      }
      props.runtime.api.rows.replaceData(nextRows)
      if (props.runtime.api.rowSelection.hasSupport()) {
        props.runtime.api.rowSelection.clearSelectedRows()
        props.syncRowSelectionSnapshotFromRuntime?.()
      }
      return true
    }

    const moveRuntimeRowsToIndex = (sourceRowIds: readonly string[], targetIndex: number): boolean => {
      if (!canMutateRows() || sourceRowIds.length === 0) {
        return false
      }
      const currentRows = readCurrentRuntimeDataRows()
      const sourceRowIdSet = new Set(sourceRowIds.map(rowId => String(rowId)))
      const movedRows = currentRows.filter(candidate => {
        const normalized = resolveDataRowId(candidate)
        return normalized != null && sourceRowIdSet.has(normalized)
      })
      if (movedRows.length === 0) {
        return false
      }
      const remainingRows = currentRows.filter(candidate => {
        const normalized = resolveDataRowId(candidate)
        return normalized == null || !sourceRowIdSet.has(normalized)
      })
      const safeTargetIndex = Number.isFinite(targetIndex)
        ? Math.max(0, Math.min(remainingRows.length, Math.trunc(targetIndex)))
        : remainingRows.length
      props.runtime.api.rows.replaceData([
        ...remainingRows.slice(0, safeTargetIndex),
        ...movedRows,
        ...remainingRows.slice(safeTargetIndex),
      ])
      if (props.runtime.api.rowSelection.hasSupport()) {
        props.runtime.api.rowSelection.selectRows(sourceRowIds)
        props.syncRowSelectionSnapshotFromRuntime?.()
      }
      return true
    }

    const moveRuntimeRowsAfter = (sourceRowIds: readonly string[], targetRowId: string): boolean => {
      if (!canMutateRows() || sourceRowIds.length === 0 || !targetRowId) {
        return false
      }
      const sourceRowIdSet = new Set(sourceRowIds.map(rowId => String(rowId)))
      if (sourceRowIdSet.has(String(targetRowId))) {
        return false
      }
      const currentRows = readCurrentRuntimeDataRows()
      const remainingRows = currentRows.filter(candidate => {
        const normalized = resolveDataRowId(candidate)
        return normalized == null || !sourceRowIdSet.has(normalized)
      })
      const targetIndex = remainingRows.findIndex(candidate => resolveDataRowId(candidate) === targetRowId)
      if (targetIndex < 0) {
        return false
      }
      return moveRuntimeRowsToIndex(sourceRowIds, targetIndex + 1)
    }

    const reorderRowsByIndex = (payload: {
      sourceRowId: string | number
      targetRowId: string | number
      placement: "before" | "after"
    }): boolean => {
      if (!canMutateRows()) {
        return false
      }
      const normalizedSourceRowId = String(payload.sourceRowId)
      const normalizedTargetRowId = String(payload.targetRowId)
      if (!normalizedSourceRowId || !normalizedTargetRowId || normalizedSourceRowId === normalizedTargetRowId) {
        return false
      }
      const resolvedSelection = resolveExistingRuntimeDataRowIds(resolveSelectedRuntimeRowIds(normalizedSourceRowId))
      const sourceRowIds = resolvedSelection.includes(normalizedSourceRowId)
        ? resolvedSelection
        : resolveExistingRuntimeDataRowIds([normalizedSourceRowId])
      if (sourceRowIds.length === 0 || sourceRowIds.includes(normalizedTargetRowId)) {
        return false
      }

      const currentRows = readCurrentRuntimeDataRows()
      const sourceRowIdSet = new Set(sourceRowIds)
      const remainingRows = currentRows.filter(candidate => {
        const normalized = resolveDataRowId(candidate)
        return normalized == null || !sourceRowIdSet.has(normalized)
      })
      const targetIndex = remainingRows.findIndex(candidate => resolveDataRowId(candidate) === normalizedTargetRowId)
      if (targetIndex < 0) {
        return false
      }

      const beforeSnapshot = captureHistorySnapshot()
      const moved = moveRuntimeRowsToIndex(
        sourceRowIds,
        payload.placement === "after" ? targetIndex + 1 : targetIndex,
      )
      if (moved) {
        restoreRowInteractionAfterReorder(sourceRowIds)
        recordRowMutation(beforeSnapshot, sourceRowIds.length > 1 ? `Move ${sourceRowIds.length} rows` : "Move row")
      }
      return moved
    }

    const reorderColumnsByHeader = (payload: {
      sourceColumnKey: string
      targetColumnKey: string
      placement: "before" | "after"
    }): boolean => {
      const normalizedSourceColumnKey = String(payload.sourceColumnKey)
      const normalizedTargetColumnKey = String(payload.targetColumnKey)
      if (!normalizedSourceColumnKey || !normalizedTargetColumnKey || normalizedSourceColumnKey === normalizedTargetColumnKey) {
        return false
      }

      const currentColumns = allColumns.value
      const sourceColumn = currentColumns.find(column => column.key === normalizedSourceColumnKey)
      const targetColumn = currentColumns.find(column => column.key === normalizedTargetColumnKey)
      if (!sourceColumn || !targetColumn) {
        return false
      }

      const previousSelection = captureColumnSelectionState()
      const previousVisibleColumns = visibleColumns.value
      const previousVisibleKeys = new Set(previousVisibleColumns.map(column => column.key))
      const targetPin = (targetColumn.pin ?? "none") as DataGridColumnPin
      const sourcePin = (sourceColumn.pin ?? "none") as DataGridColumnPin
      const targetZone = resolveColumnZone(targetPin)
      const projectedSnapshot = props.runtime.columnSnapshot.value as DataGridProjectedColumnSnapshot
      const targetZoneKeys = projectedSnapshot.zoneOrder?.[targetZone]
        ?? currentColumns
          .filter(column => ((column.pin ?? "none") as DataGridColumnPin) === targetPin)
          .map(column => column.key)
      const nextZoneOrder = reorderColumnZoneKeys(
        targetZoneKeys,
        normalizedSourceColumnKey,
        normalizedTargetColumnKey,
        payload.placement,
      )
      const nextVisibleColumnKeys = (["pinnedLeft", "center", "pinnedRight"] as const).flatMap(zone => {
        if (zone === targetZone) {
          return nextZoneOrder.filter(key => previousVisibleKeys.has(key))
        }
        return previousVisibleColumns
          .filter(column => column.key !== normalizedSourceColumnKey
            && resolveColumnZone((column.pin ?? "none") as DataGridColumnPin) === zone)
          .map(column => column.key)
      })
      if (sourcePin !== targetPin) {
        props.runtime.api.columns.setPin(normalizedSourceColumnKey, targetPin)
      }
      const columnsApi = props.runtime.api.columns as DataGridProjectedColumnsApi
      columnsApi.setZoneOrder?.(targetZone, nextZoneOrder)
      const nextSelectionColumnKeys = resolveSelectionColumnKeys(nextVisibleColumnKeys)
      // The public column snapshot may publish its new order on the next runtime
      // update. Remap selection against the order we just applied so body cells
      // follow the same stable column keys immediately as the header does.
      restoreColumnInteractionAfterReorder(previousSelection, nextSelectionColumnKeys)
      return true
    }

    const clearPendingRowClipboardOperation = (): boolean => {
      if (!rowClipboardBuffer.value) {
        return false
      }
      rowClipboardBuffer.value = null
      return true
    }

    const isRowInPendingClipboardCut = (
      row: import("@affino/datagrid-vue/headless").DataGridRowNode<Record<string, unknown>>,
    ): boolean => {
      if (row.kind === "group") {
        return false
      }
      const pending = rowClipboardBuffer.value
      if (!pending) {
        return false
      }
      return pending.sourceRowIds.includes(String(row.rowId))
    }

    const hasDelegatedStructuralRowAction = (): boolean => typeof props.runStructuralRowAction === "function"

    let contextMenuVisible = () => false
    let closeRuntimeContextMenu = (): void => undefined
    let openRuntimeContextMenuFromCurrentCell = (): void => undefined
    const highlightedFindReplaceCell = ref<DataGridFindReplaceVisualTarget | null>(null)
    let runRowIndexContextAction = async (
      _action: RendererRowIndexKeyboardAction,
      _rowId: string | number,
    ): Promise<boolean> => false

    const resolveRowIndexMenuLabel = (
      actionId: RendererContextMenuActionId,
      customLabel?: string,
    ): string => {
      if (customLabel) {
        return customLabel
      }
      const label = DEFAULT_CONTEXT_MENU_ACTION_LABELS[actionId]
      const shortcutHint = ROW_INDEX_MENU_SHORTCUT_HINTS[actionId]
      return shortcutHint ? `${label} (${shortcutHint})` : label
    }

    const resolveServerHistoryDataSource = (): RendererServerHistoryDataSourceLike | null => {
      const dataSource = (props.runtimeRowModel as unknown as { dataSource?: unknown } | null | undefined)?.dataSource
      if (!dataSource || typeof dataSource !== "object") {
        return null
      }
      const candidate = dataSource as RendererServerHistoryDataSourceLike
      return typeof candidate.undoHistoryStack === "function" && typeof candidate.redoHistoryStack === "function"
        ? candidate
        : null
    }

    const serverHistoryStatus = ref<RendererServerHistoryStatusLike>({ canUndo: false, canRedo: false })

    watch(
      () => [props.runtimeRowModel, props.serverHistory] as const,
      ([_rowModel, serverHistory], _previous, onCleanup) => {
        if (!serverHistory) {
          serverHistoryStatus.value = { canUndo: false, canRedo: false }
          return
        }
        const dataSource = resolveServerHistoryDataSource()
        serverHistoryStatus.value = dataSource?.getCachedHistoryStatus?.() ?? { canUndo: false, canRedo: false }
        if (!dataSource) {
          return
        }
        let active = true
        const unsubscribe = dataSource.subscribeHistoryStatus?.(status => {
          serverHistoryStatus.value = status
        })
        void dataSource.getHistoryStatus?.()
          .then(status => {
            if (active) {
              serverHistoryStatus.value = status
            }
          })
          .catch(() => undefined)
        onCleanup(() => {
          active = false
          unsubscribe?.()
        })
      },
      { immediate: true },
    )

    const serverHistoryAdapter: DataGridTableStageHistoryAdapter = {
      captureSnapshot: () => null,
      recordIntentTransaction: () => undefined,
      recordServerFillTransaction: () => undefined,
      canUndo: () => serverHistoryStatus.value.canUndo === true,
      canRedo: () => serverHistoryStatus.value.canRedo === true,
      runHistoryAction: async direction => {
        if (!props.serverHistory) {
          return null
        }
        const dataSource = resolveServerHistoryDataSource()
        if (!dataSource) {
          return null
        }
        if (direction === "undo" && serverHistoryStatus.value.canUndo !== true) {
          return null
        }
        if (direction === "redo" && serverHistoryStatus.value.canRedo !== true) {
          return null
        }
        const result = direction === "undo"
          ? await dataSource.undoHistoryStack?.()
          : await dataSource.redoHistoryStack?.()
        if (result) {
          serverHistoryStatus.value = {
            ...serverHistoryStatus.value,
            ...(typeof result.canUndo === "boolean" ? { canUndo: result.canUndo } : {}),
            ...(typeof result.canRedo === "boolean" ? { canRedo: result.canRedo } : {}),
            ...(typeof result.latestUndoOperationId !== "undefined" ? { latestUndoOperationId: result.latestUndoOperationId } : {}),
            ...(typeof result.latestRedoOperationId !== "undefined" ? { latestRedoOperationId: result.latestRedoOperationId } : {}),
            ...(typeof result.datasetVersion !== "undefined" ? { datasetVersion: result.datasetVersion } : {}),
          }
        }
        return typeof result?.operationId === "string" && result.operationId.length > 0
          ? result.operationId
          : (direction === "undo" ? result?.latestRedoOperationId ?? null : result?.latestUndoOperationId ?? null)
      },
    }

    const {
      tableStageProps,
      tableStageContext,
      historyController,
      copySelectedCells,
      pasteSelectedCells,
      cutSelectedCells,
      clearSelectedCells,
      captureHistorySnapshot,
      captureHistorySnapshotForRowIds,
      recordHistoryIntentTransaction,
      revealCellInComfortZone,
      isInteractionActive,
      cancelTransientInteractions,
    } = useDataGridTableStageRuntime<Record<string, unknown>>({
      mode: modeRef as Ref<DataGridMode>,
      stickyGroupRows: computed(() => props.stickyGroupRows),
      hasGrouping: computed(() => Boolean(currentGroupBy.value?.fields.length)),
      layoutMode: computed(() => props.layoutMode),
      minRows: computed(() => props.minRows),
      maxRows: computed(() => props.maxRows),
      placeholderRows: computed(() => props.placeholderRows),
      enableFillHandle: computed(() => props.fillHandle),
      enableRangeMove: computed(() => props.rangeMove),
      enableCellSelection: computed(() => props.enableCellSelection),
      rows: rowsRef,
      sourceRows: rowsRef,
      resolveSourceRowId: props.resolveSourceRowId,
      onGroupToggle: (row, wasExpanded) => {
        if (!wasExpanded || row.kind !== "group" || row.rowId == null) return
        void nextTick(async () => {
          // Collapse changes the flattened projection and can trigger native
          // scroll anchoring. Resolve and scroll to the group's new position
          // only after that projection has committed.
          const groupRowIndex = props.runtime.resolveBodyRowIndexById(row.rowId as string | number)
          const resolvedGroupRowIndex = groupRowIndex >= 0
            ? groupRowIndex
            : Number.isInteger(row.displayIndex) ? row.displayIndex : -1
          if (resolvedGroupRowIndex >= 0) {
            await revealCellInComfortZone(resolvedGroupRowIndex, 0)
          }
          requestDataGridAnimationFrame(() => {
            const rowElements = Array.from(stageHostRef.value?.querySelectorAll<HTMLElement>(
              '.grid-row[data-row-index]:not([aria-hidden="true"]):not([data-datagrid-row-layer="sticky-top"])',
            ) ?? []).filter(element => Number(element.dataset.rowIndex) === resolvedGroupRowIndex)
            const rowElement = rowElements.find(element => element.querySelector('.grid-cell[data-column-key] button:not([disabled])'))
              ?? rowElements.find(element => element.querySelector(".grid-cell[data-column-key]"))
              ?? rowElements[0]
            const focusTarget = rowElement?.querySelector<HTMLElement>(
              '.grid-cell[data-column-key] button:not([disabled])',
            ) ?? rowElement?.querySelector<HTMLElement>(".grid-cell[data-column-key]")
            focusTarget?.focus({ preventScroll: true })
          })
        })
      },
      runtime: props.runtime,
      runtimeRowModel: props.runtimeRowModel ?? null,
      rowVersion,
      totalRuntimeRows,
      visibleColumns,
      rowRenderMode: computed(() => props.renderMode),
      rowHeightMode,
      rendererPolicy: computed(() => props.rendererPolicy),
      normalizedBaseRowHeight,
      selectionSnapshot: props.selectionSnapshot,
      selectionAnchor: props.selectionAnchor,
      rowSelectionSnapshot: props.rowSelectionSnapshot,
      rowHover: computed(() => props.rowHover),
      stripedRows: computed(() => props.stripedRows),
      chromeSignature: gridLinesChromeSignature,
      onCellEdit: props.onCellEdit,
      showRowIndex: computed(() => props.showRowIndex),
      indexColumnStyle: computed(() => props.indexColumnStyle),
      showRowSelection: computed(() => props.rowSelection),
      rowHeaderAction: computed(() => props.rowHeaderAction),
      isRowSelectable: props.isRowSelectable,
      rowSelectionColumnWidth: computed(() => props.rowSelectionColumnWidth),
      isRowInPendingClipboardCut,
      syncSelectionSnapshotFromRuntime: props.syncSelectionSnapshotFromRuntime,
      syncRowSelectionSnapshotFromRuntime: props.syncRowSelectionSnapshotFromRuntime,
      flushRowSelectionSnapshotUpdates: props.flushRowSelectionSnapshotUpdates,
      clearExternalPendingClipboardOperation: clearPendingRowClipboardOperation,
      reportFillWarning: reportGridStatus,
      reportClipboardPasteResult: props.reportClipboardPasteResult,
      reportCenterPaneDiagnostics: props.reportCenterPaneDiagnostics,
      reportFillPlumbingState: props.reportFillPlumbingState,
      reportFillPlumbingDetail: props.reportFillPlumbingDetail,
      firstColumnKey,
      columnFilterTextByKey,
      filterRowEnabled: computed(() => props.filterRow),
      filterRowDraftByKey,
      updateFilterRowDraft,
      applyFilterRowDraft,
      cancelFilterRowDraft,
      virtualization: computed(() => props.virtualization),
      toggleSortForColumn,
      sortIndicator,
      setColumnFilterText,
      columnMenuEnabled: computed(() => props.columnMenu.enabled),
      columnMenuTrigger: computed(() => props.columnMenu.trigger),
      columnMenuMaxFilterValues: computed(() => props.columnMenu.maxFilterValues),
      resolveColumnMenuItems,
      resolveColumnMenuDisabledItems,
      resolveColumnMenuDisabledReasons,
      resolveColumnMenuLabels,
      resolveColumnMenuActionOptions,
      resolveColumnMenuCustomItems,
      isColumnFilterActive,
      isColumnGrouped,
      resolveColumnGroupOrder,
      resolveColumnMenuSortDirection,
      resolveColumnMenuSelectedTokens: resolveCurrentValueFilterTokens,
      resolveColumnMenuValueEntries,
      applyColumnMenuSort,
      applyColumnMenuPin,
      applyColumnMenuGroupBy,
      applyColumnMenuFilter,
      clearColumnMenuFilter,
      resolveColumnMenuCondition,
      applyColumnMenuCondition,
      clearColumnMenuCondition,
      activeColumnMenu,
      openColumnMenu,
      closeColumnMenu,
      applyRowHeightSettings,
      cloneRowData,
      readSelectionCell: props.readSelectionCell,
      historyEnabled: computed(() => props.history.enabled),
      historyMaxDepth: computed(() => props.history.depth),
      historyShortcuts: computed(() => props.history.shortcuts),
      history: props.history.adapter ?? (props.serverHistory && resolveServerHistoryDataSource() ? serverHistoryAdapter : undefined),
      isCellEditable: props.isCellEditable,
      isContextMenuVisible: () => contextMenuVisible(),
      closeContextMenu: () => closeRuntimeContextMenu(),
      openContextMenuFromCurrentCell: () => {
        openRuntimeContextMenuFromCurrentCell()
      },
      runRowIndexKeyboardAction: (action, rowId) => runRowIndexContextAction(action, rowId),
      reorderColumnsByHeader: props.columnReorder.enabled ? reorderColumnsByHeader : undefined,
      reorderRowsByIndex: props.rowReorder.enabled ? reorderRowsByIndex : undefined,
      cellClass: (row, rowIndex, column, columnIndex) => {
        const target = highlightedFindReplaceCell.value
        const highlightedClass = !target || row.kind === "group" || row.rowId == null
          ? null
          : (row.rowId !== target.rowId || column.key !== target.columnKey
              ? null
              : {
                  "grid-cell--find-match-active": true,
                  "grid-cell--find-match-flash-a": target.flashPhase === 0,
                  "grid-cell--find-match-flash-b": target.flashPhase === 1,
                })
        return mergeCellClasses(
          highlightedClass,
          props.cellClass?.(row, rowIndex, column, columnIndex),
        )
      },
      cellStyle: props.cellStyle,
    })

    watch(
      () => props.registerHistoryController,
      registerHistoryController => {
        registerHistoryController?.(historyController)
      },
      { immediate: true },
    )

    watch(
      () => props.registerSavedViewInteractionController,
      registerController => {
        registerController?.({
          isActive: () => Boolean(isInteractionActive.value || stageHostRef.value?.querySelector(".cell-editor-input")),
          cancel: cancelTransientInteractions,
        })
      },
      { immediate: true },
    )

    watch(
      () => props.registerStructuralRowActionRunner,
      registerStructuralRowActionRunner => {
        registerStructuralRowActionRunner?.(runResolvedStructuralRowAction)
      },
      { immediate: true },
    )

    watch(
      () => props.history.shortcuts,
      (shortcutMode, _previous, onCleanup) => {
        if (shortcutMode !== "window" || typeof window === "undefined") {
          return
        }
        const handleWindowKeydown = (event: KeyboardEvent) => {
          if (event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey)) {
            return
          }
          const key = event.key.toLowerCase()
          const direction = key === "z"
            ? (event.shiftKey ? "redo" : "undo")
            : (key === "y" && !event.shiftKey ? "redo" : null)
          if (!direction) {
            return
          }
          event.preventDefault()
          void historyController.runHistoryAction(direction)
        }
        window.addEventListener("keydown", handleWindowKeydown)
        onCleanup(() => {
          window.removeEventListener("keydown", handleWindowKeydown)
        })
      },
      { immediate: true },
    )

    onBeforeUnmount(() => {
      closeColumnMenu()
      props.registerHistoryController?.(null)
      props.registerSavedViewInteractionController?.(null)
      props.registerStructuralRowActionRunner?.(null)
    })

    const stageVisibleColumns = computed(() => tableStageProps.value.columns.visibleColumns)
    const applyActiveCell = (coord: MenuCoord): void => {
      props.runtime.api.selection.setSnapshot(buildSingleCellSelectionSnapshot(coord))
      props.syncSelectionSnapshotFromRuntime()
    }
    let activationSequence = 0
    let activationDisposed = false
    const unregisterCellActivation = props.runtime.registerCellActivationAdapter(async (target, options = {}) => {
      const requestId = ++activationSequence
      const isCancelled = (): DataGridActivateCellResult | null => {
        if (activationDisposed) return { status: "cancelled", reason: "disposed" }
        if (options.signal?.aborted) return { status: "cancelled", reason: "aborted" }
        if (requestId !== activationSequence) return { status: "cancelled", reason: "superseded" }
        return null
      }
      const cancelled = isCancelled()
      if (cancelled) return cancelled
      if (isInteractionActive.value || stageHostRef.value?.querySelector(".cell-editor-input")) {
        return { status: "cancelled", reason: "interaction-active" }
      }
      let visibleColumnIndex = stageVisibleColumns.value.findIndex(column => column.key === target.columnKey)
      if (visibleColumnIndex < 0) {
        const columnExists = props.runtime.api.columns.get(target.columnKey) != null
        return { status: "unavailable", reason: columnExists ? "column-hidden" : "column-not-found" }
      }
      let rowIndex = props.runtime.resolveBodyRowIndexById(target.rowId)
      const sourceRow = props.runtime.api.rows.getById(target.rowId)
      const rowModelCapabilities = props.runtimeRowModel as {
        kind?: string
        getSparseRowModelDiagnostics?: () => unknown
      } | null
      const sparseRowModel = Boolean(rowModelCapabilities && (
        rowModelCapabilities.kind === "server"
        || typeof rowModelCapabilities.getSparseRowModelDiagnostics === "function"
      ))
      if (rowIndex < 0 && !sourceRow) {
        return { status: "unavailable", reason: sparseRowModel ? "row-not-loaded" : "row-not-found" }
      }
      if (rowIndex < 0 && sourceRow && sparseRowModel) {
        return { status: "unavailable", reason: "row-not-loaded" }
      }
      if (rowIndex < 0 && sourceRow) {
        const projection = props.runtimeRowModel?.resolveRowProjection?.(target.rowId)
        if (projection?.status === "ancestor-collapsed" && options.expandAncestors !== true) {
          return { status: "unavailable", reason: "ancestor-collapsed" }
        }
        if (projection?.status === "ancestor-collapsed") {
          for (const key of projection.collapsedGroupKeys) props.runtime.api.rows.expandGroup(key)
          await nextTick()
          const expansionCancelled = isCancelled()
          if (expansionCancelled) return expansionCancelled
          rowIndex = props.runtime.resolveBodyRowIndexById(target.rowId)
        }
        if (rowIndex < 0) {
          const nextProjection = props.runtimeRowModel?.resolveRowProjection?.(target.rowId)
          return { status: "unavailable", reason: nextProjection?.status === "ancestor-collapsed"
            ? "ancestor-collapsed"
            : "row-filtered-out" }
        }
      }
      const row = props.runtime.getBodyRowAtIndex(rowIndex)
      if (!row || row.kind === "group") return { status: "unavailable", reason: "row-not-found" }
      await revealCellInComfortZone(rowIndex, visibleColumnIndex, { focus: false })
      await nextTick()
      const afterRevealCancelled = isCancelled()
      if (afterRevealCancelled) return afterRevealCancelled
      if (isInteractionActive.value || stageHostRef.value?.querySelector(".cell-editor-input")) {
        return { status: "cancelled", reason: "interaction-active" }
      }
      const currentRowIndex = props.runtime.resolveBodyRowIndexById(target.rowId)
      const currentColumnIndex = stageVisibleColumns.value.findIndex(column => column.key === target.columnKey)
      if (currentRowIndex < 0) {
        const resolution = props.runtime.api.rows.resolveById(target.rowId)
        return { status: "unavailable", reason: resolution.status === "not-loaded" ? "row-not-loaded" : "row-filtered-out" }
      }
      if (currentColumnIndex < 0) {
        return { status: "unavailable", reason: props.runtime.api.columns.get(target.columnKey) ? "column-hidden" : "column-not-found" }
      }
      if (currentRowIndex !== rowIndex || currentColumnIndex !== visibleColumnIndex) {
        rowIndex = currentRowIndex
        visibleColumnIndex = currentColumnIndex
        await revealCellInComfortZone(rowIndex, visibleColumnIndex, { focus: false })
        await nextTick()
        const reRevealCancelled = isCancelled()
        if (reRevealCancelled) return reRevealCancelled
      } else {
        rowIndex = currentRowIndex
        visibleColumnIndex = currentColumnIndex
      }
      const commitRow = props.runtime.getBodyRowAtIndex(rowIndex)
      if (!commitRow || commitRow.kind === "group" || commitRow.rowId !== target.rowId) {
        return { status: "unavailable", reason: "row-filtered-out" }
      }
      const cell = Array.from(stageHostRef.value?.querySelectorAll<HTMLElement>(
        '.grid-cell[data-row-id][data-column-key]:not([aria-hidden="true"])',
      ) ?? []).find(element => element.dataset.rowId === String(target.rowId)
        && element.dataset.columnKey === target.columnKey)
      if (!cell) return { status: "unavailable", reason: "row-not-loaded" }
      const beforeCommitCancelled = isCancelled()
      if (beforeCommitCancelled) return beforeCommitCancelled
      if (props.runtime.resolveBodyRowIndexById(target.rowId) !== rowIndex
        || stageVisibleColumns.value[visibleColumnIndex]?.key !== target.columnKey) {
        return { status: "cancelled", reason: "superseded" }
      }
      if (options.focus === true) cell.focus({ preventScroll: true })
      if (options.selection === "replace") {
        props.runtime.api.selection.setSnapshot(buildSingleCellSelectionSnapshot({
          rowIndex,
          columnIndex: visibleColumnIndex,
        }), {
          ...(options.origin ? { origin: options.origin } : {}),
          ...(options.operationId ? { operationId: options.operationId } : {}),
        })
        props.syncSelectionSnapshotFromRuntime()
      }
      return { status: "activated" }
    })
    onBeforeUnmount(() => {
      activationDisposed = true
      activationSequence += 1
      unregisterCellActivation()
    })
    const isFindReplaceCellEditable = (
      row: import("@affino/datagrid-vue/headless").DataGridRowNode<Record<string, unknown>>,
      rowIndex: number,
      column: DataGridColumnSnapshot,
      _columnIndex: number,
    ): boolean => {
      if (row.kind === "group" || row.rowId == null || column.column.capabilities?.editable === false) {
        return false
      }
      if (!props.isCellEditable) {
        return true
      }
      return props.isCellEditable({
        row: row.data,
        rowId: row.rowId,
        rowIndex,
        column: column.column,
        columnKey: column.key,
      })
    }
    const findReplaceRef = shallowRef<UseDataGridAppFindReplaceResult | null>(null)
    const ensureFindReplace = async (): Promise<UseDataGridAppFindReplaceResult> => {
      if (findReplaceRef.value) {
        return findReplaceRef.value
      }
      const { useDataGridAppFindReplace } = await import("../useDataGridAppFindReplace")
      const feature = useDataGridAppFindReplace<Record<string, unknown>, unknown>({
        runtime: props.runtime,
        visibleColumns,
        stageVisibleColumns,
        resolveCurrentCellCoord,
        applyActiveCell,
        revealCellInComfortZone,
        captureRowsSnapshot: captureHistorySnapshot,
        captureRowsSnapshotForRowIds: captureHistorySnapshotForRowIds,
        recordHistoryIntentTransaction,
        isCellEditable: isFindReplaceCellEditable,
      })
      findReplaceRef.value = feature
      return feature
    }
    const findReplace = {
      isPanelOpen: computed(() => findReplaceRef.value?.isPanelOpen.value ?? false),
      findText: computed(() => findReplaceRef.value?.findText.value ?? ""),
      replaceText: computed(() => findReplaceRef.value?.replaceText.value ?? ""),
      matchCase: computed(() => findReplaceRef.value?.matchCase.value ?? false),
      statusText: computed(() => findReplaceRef.value?.statusText.value ?? ""),
      active: computed(() => findReplaceRef.value?.active.value ?? false),
      canFind: computed(() => findReplaceRef.value?.canFind.value ?? false),
      canReplaceCurrent: computed(() => findReplaceRef.value?.canReplaceCurrent.value ?? false),
      canReplaceAll: computed(() => findReplaceRef.value?.canReplaceAll.value ?? false),
      highlightedCell: computed(() => findReplaceRef.value?.highlightedCell.value ?? null),
      openPanel: async (): Promise<void> => {
        const feature = await ensureFindReplace()
        feature.openPanel()
      },
      closePanel: (): void => {
        findReplaceRef.value?.closePanel()
      },
      updateFindText: async (value: string): Promise<void> => {
        const feature = await ensureFindReplace()
        feature.updateFindText(value)
      },
      updateReplaceText: async (value: string): Promise<void> => {
        const feature = await ensureFindReplace()
        feature.updateReplaceText(value)
      },
      updateMatchCase: async (value: boolean): Promise<void> => {
        const feature = await ensureFindReplace()
        feature.updateMatchCase(value)
      },
      findNext: async (): Promise<boolean> => {
        const feature = await ensureFindReplace()
        return feature.findNext()
      },
      findPrevious: async (): Promise<boolean> => {
        const feature = await ensureFindReplace()
        return feature.findPrevious()
      },
      replaceCurrent: async (): Promise<boolean> => {
        const feature = await ensureFindReplace()
        return feature.replaceCurrent()
      },
      replaceAll: async (): Promise<number> => {
        const feature = await ensureFindReplace()
        return feature.replaceAll()
      },
    }

    watch(
      () => findReplace.highlightedCell.value,
      nextHighlightedCell => {
        highlightedFindReplaceCell.value = nextHighlightedCell
      },
      { immediate: true },
    )

    const {
      contextMenu,
      contextMenuRef,
      contextMenuStyle,
      closeContextMenu,
      openContextMenu,
      onContextMenuKeyDown,
    } = useDataGridContextMenu()

    contextMenuVisible = () => contextMenu.value.visible
    closeRuntimeContextMenu = closeContextMenu

    const viewportContextRouter = useDataGridViewportContextMenuRouter<MenuCoord, MenuRange>({
      isInteractionBlocked: () => false,
      isRangeMoveModifierActive: () => false,
      resolveSelectionRange: resolveCurrentSelectionRange,
      resolveCellCoordFromDataset,
      applyCellSelection: (coord: MenuCoord) => {
        applyActiveCell(coord)
      },
      resolveActiveCellCoord: resolveCurrentCellCoord,
      setActiveCellCoord: (coord: MenuCoord) => {
        applyActiveCell(coord)
      },
      cellCoordsEqual: (left: MenuCoord | null, right: MenuCoord | null) => left?.rowIndex === right?.rowIndex && left?.columnIndex === right?.columnIndex,
      isMultiCellSelection,
      isCoordInsideRange,
      openContextMenu,
      closeContextMenu,
      isColumnContextEnabled: (columnKey: string) => {
        if (!props.cellMenu.enabled) {
          return false
        }
        return resolveDataGridCellMenuItems(props.cellMenu, columnKey).length > 0
      },
      isRowIndexContextEnabled: () => props.rowIndexMenu.enabled && props.showRowIndex,
    } as unknown as Parameters<typeof useDataGridViewportContextMenuRouter<MenuCoord, MenuRange>>[0])

    const contextMenuAnchor = useDataGridContextMenuAnchor({
      resolveCurrentCellCoord,
      resolveViewportElement: () => stageHostRef.value,
      resolveRowAtIndex: (rowIndex: number) => props.runtime.getBodyRowAtIndex(rowIndex) ?? undefined,
      resolveColumnAtIndex: (columnIndex: number) => visibleColumns.value[columnIndex] ?? undefined,
      resolveSelectionRange: resolveCurrentSelectionRange,
      isMultiCellSelection: (range: MenuRange) => isMultiCellSelection(range),
      isCoordInsideRange,
      openContextMenu,
      isColumnContextEnabled: column => props.cellMenu.enabled && resolveDataGridCellMenuItems(props.cellMenu, column.key).length > 0,
    })

    openRuntimeContextMenuFromCurrentCell = () => {
      contextMenuAnchor.openContextMenuFromCurrentCell()
    }

    const openRuntimeRowIndexContextMenu = (rowId: string | number): boolean => {
      if (!props.rowIndexMenu.enabled || !props.showRowIndex || !stageHostRef.value) {
        return false
      }
      const normalizedRowId = String(rowId)
      const selector = `.datagrid-stage__row-index-cell[data-row-id-type="${typeof rowId}"][data-row-id="${escapeCssAttributeValue(normalizedRowId)}"]`
      const rowIndexCell = stageHostRef.value.querySelector<HTMLElement>(selector)
      if (!rowIndexCell) {
        return false
      }
      const rect = rowIndexCell.getBoundingClientRect()
      openContextMenu(
        rect.left + Math.max(10, Math.min(rect.width / 2, Math.max(10, rect.width - 10))),
        rect.bottom - 4,
        {
          zone: "row-index",
          rowId,
        } as unknown as Parameters<typeof openContextMenu>[2],
      )
      return true
    }

    const recordRowMutation = (
      beforeSnapshot: unknown,
      label: string,
    ): void => {
      recordHistoryIntentTransaction({
        intent: "edit",
        label,
      }, beforeSnapshot)
    }

    async function runResolvedStructuralRowAction(
      action: DataGridStructuralRowActionId,
      rowId: string | number,
    ): Promise<boolean> {
      const normalizedRowId = String(rowId)
      const placeholderVisualRowIndex = resolvePlaceholderVisualRowIndex(normalizedRowId)
      const targetRow = placeholderVisualRowIndex == null ? resolveRuntimeRowById(rowId) : null
      const selectedRowIds = resolveTypedDeleteRowIds(rowId)
      const delegated = await props.runStructuralRowAction?.({
        action,
        rowId,
        row: targetRow && targetRow.kind !== "group" ? targetRow : null,
        rowIndex: placeholderVisualRowIndex ?? props.runtime.resolveBodyRowIndexById(normalizedRowId),
        placeholderVisualRowIndex,
        selectedRowIds,
      })
      if (typeof delegated === "boolean") {
        return delegated
      }

      if (placeholderVisualRowIndex != null) {
        if (action === "delete-selected-rows") {
          if (selectedRowIds.length === 0) {
            return false
          }
          const beforeSnapshot = captureHistorySnapshot()
          const includesPlaceholder = currentSelectionIncludesPlaceholderRow()
          const placeholderSelectedRowIds = resolveExistingRuntimeDataRowIds(resolveSelectedRuntimeRowIds(normalizedRowId))
          const removed = removeRuntimeRows(placeholderSelectedRowIds)
          if (removed) {
            recordRowMutation(beforeSnapshot, includesPlaceholder || selectedRowIds.length <= 1
              ? "Delete row"
              : `Delete ${selectedRowIds.length} rows`)
          }
          return removed
        }
        if (action === "insert-row-above") {
          const beforeSnapshot = captureHistorySnapshot()
          const inserted = insertPlaceholderRowAtVisualIndex(
            placeholderVisualRowIndex,
            placeholderVisualRowIndex,
          )
          if (inserted) {
            recordRowMutation(beforeSnapshot, "Insert row above")
          }
          return inserted
        }
        if (action === "insert-row-below") {
          const beforeSnapshot = captureHistorySnapshot()
          const inserted = insertPlaceholderRowAtVisualIndex(
            placeholderVisualRowIndex + 1,
            placeholderVisualRowIndex + 1,
          )
          if (inserted) {
            recordRowMutation(beforeSnapshot, "Insert row below")
          }
          return inserted
        }
        return false
      }

      if (!targetRow || targetRow.kind === "group") {
        return false
      }

      if (action === "delete-selected-rows") {
        const targetId = targetRow?.rowId
        const rowsToDelete = selectedRowIds.length > 0
          ? selectedRowIds
          : targetId != null ? [targetId] : []
        if (rowsToDelete.length === 0) {
          return false
        }
        const beforeSnapshot = captureHistorySnapshot()
        const includesPlaceholder = currentSelectionIncludesPlaceholderRow()
        const rowsById = new Set(rowsToDelete)
        const nextRows = readCurrentRuntimeDataRows().filter(candidate => {
          const candidateId = resolveTypedDataRowId(candidate)
          return candidateId == null || !rowsById.has(candidateId)
        })
        const removed = nextRows.length !== props.runtime.api.rows.getCount()
        if (removed) props.runtime.api.rows.replaceData(nextRows)
        if (removed && props.runtime.api.rowSelection.hasSupport()) {
          props.runtime.api.rowSelection.clearSelectedRows()
          props.syncRowSelectionSnapshotFromRuntime?.()
        }
        if (removed) {
          recordRowMutation(beforeSnapshot, includesPlaceholder
            ? "Delete row"
            : rowsToDelete.length > 1 ? `Delete ${rowsToDelete.length} rows` : "Delete row")
        }
        return removed
      }
      if (action === "insert-row-above") {
        if (!canInsertRows()) {
          return false
        }
        const beforeSnapshot = captureHistorySnapshot()
        const inserted = props.runtime.api.rows.insertDataBefore(
          rowId,
          [buildInsertedRowInput(targetRow.data, resolveSourceRowTemplateByRowId(normalizedRowId))],
        )
        if (inserted) {
          recordRowMutation(beforeSnapshot, "Insert row above")
        }
        return inserted
      }
      if (action === "insert-row-below") {
        if (!canInsertRows()) {
          return false
        }
        const beforeSnapshot = captureHistorySnapshot()
        const inserted = props.runtime.api.rows.insertDataAfter(
          rowId,
          [buildInsertedRowInput(targetRow.data, resolveSourceRowTemplateByRowId(normalizedRowId))],
        )
        if (inserted) {
          recordRowMutation(beforeSnapshot, "Insert row below")
        }
        return inserted
      }

      return false
    }

    runRowIndexContextAction = async (
      action: RendererRowIndexKeyboardAction,
      rowId: string | number,
    ): Promise<boolean> => {
      const normalizedRowId = String(rowId)
      if (action === "open-row-menu") {
        return openRuntimeRowIndexContextMenu(normalizedRowId)
      }
      if (action === "insert-row-above" || action === "insert-row-below" || action === "delete-selected-rows") {
        return runResolvedStructuralRowAction(action, rowId)
      }
      const placeholderVisualRowIndex = resolvePlaceholderVisualRowIndex(normalizedRowId)
      if (placeholderVisualRowIndex != null) {
        if (action === "paste-row") {
          if (!canInsertRows()) {
            return false
          }
          const rowClipboard = await readRowClipboardRows()
          if (!rowClipboard || rowClipboard.rows.length === 0) {
            return false
          }
          const rows = rowClipboard.rows
          const beforeSnapshot = captureHistorySnapshot()
          const pendingCutSourceRowIds = rowClipboard.trusted && rowClipboard.operation === "cut"
            ? rowClipboard.sourceRowIds
            : []
          const sourceRows = materializePlaceholderRowsUpTo(placeholderVisualRowIndex + 1)
          if (!sourceRows) {
            return false
          }
          const insertIndex = Math.max(0, placeholderVisualRowIndex + 1)
          const sourceRowTemplate = resolveSourceRowTemplateByRowId(
            pendingCutSourceRowIds[0] ?? normalizedRowId,
          ) ?? resolveSourceRowTemplateByRowId(normalizedRowId)
          const inserted = pendingCutSourceRowIds.length > 0
            ? moveRuntimeRowsToIndex(pendingCutSourceRowIds, insertIndex)
            : props.runtime.api.rows.insertDataAt(
                insertIndex,
                rows.map(row => cloneRowWithFreshIdentity(row, sourceRowTemplate)),
              )
          if (inserted && rowClipboard.trusted && rowClipboard.operation === "cut") {
            rowClipboardBuffer.value = null
          }
          if (inserted) {
            recordRowMutation(
              beforeSnapshot,
              pendingCutSourceRowIds.length > 0
                ? (pendingCutSourceRowIds.length > 1 ? `Move ${pendingCutSourceRowIds.length} rows` : "Move row")
                : (rows.length > 1 ? `Paste ${rows.length} rows` : "Paste row"),
            )
          }
          return inserted
        }
        return false
      }
      const targetRow = resolveRuntimeRowById(normalizedRowId)
      if (!targetRow || targetRow.kind === "group") {
        return false
      }
      if (action === "copy-row") {
        const rowIds = resolveExistingRuntimeDataRowIds(resolveSelectedRuntimeRowIds(normalizedRowId))
        const rows = resolveExistingRuntimeDataRowsByIds(rowIds)
        return setRowClipboardRows(
          rows.length > 0 ? rows : [targetRow.data],
          "copy",
          rowIds.length > 0 ? rowIds : [normalizedRowId],
        )
      }
      if (action === "cut-row") {
        const rowIds = resolveExistingRuntimeDataRowIds(resolveSelectedRuntimeRowIds(normalizedRowId))
        const rows = resolveExistingRuntimeDataRowsByIds(rowIds)
        return setRowClipboardRows(
          rows.length > 0 ? rows : [targetRow.data],
          "cut",
          rowIds.length > 0 ? rowIds : [normalizedRowId],
        )
      }
      if (action === "paste-row") {
        if (!canInsertRows()) {
          return false
        }
        const rowClipboard = await readRowClipboardRows()
        if (!rowClipboard || rowClipboard.rows.length === 0) {
          return false
        }
        const rows = rowClipboard.rows
        const beforeSnapshot = captureHistorySnapshot()
        const pendingCutSourceRowIds = rowClipboard.trusted && rowClipboard.operation === "cut"
          ? rowClipboard.sourceRowIds
          : []
        const sourceRowTemplate = resolveSourceRowTemplateByRowId(
          pendingCutSourceRowIds[0] ?? normalizedRowId,
        ) ?? resolveSourceRowTemplateByRowId(normalizedRowId)
        const inserted = pendingCutSourceRowIds.length > 0
          ? moveRuntimeRowsAfter(pendingCutSourceRowIds, normalizedRowId)
          : props.runtime.api.rows.insertDataAfter(
              rowId,
              rows.map(row => cloneRowWithFreshIdentity(row, sourceRowTemplate)),
            )
        if (inserted && rowClipboard.trusted && rowClipboard.operation === "cut") {
          rowClipboardBuffer.value = null
        }
        if (inserted) {
          recordRowMutation(
            beforeSnapshot,
            pendingCutSourceRowIds.length > 0
              ? (pendingCutSourceRowIds.length > 1 ? `Move ${pendingCutSourceRowIds.length} rows` : "Move row")
              : (rows.length > 1 ? `Paste ${rows.length} rows` : "Paste row"),
          )
        }
        return inserted
      }

      return false
    }

    const contextMenuActionRouter = useDataGridContextMenuActionRouter({
      resolveContextMenuState: () => ({
        zone: contextMenu.value.zone as RendererContextMenuZone,
        columnKey: contextMenu.value.columnKey,
        rowId: contextMenu.value.rowId,
      }),
      runHeaderContextAction: () => false,
      runRowIndexContextAction,
      copySelection: copySelectedCells,
      pasteSelection: pasteSelectedCells,
      cutSelection: cutSelectedCells,
      clearCurrentSelection: clearSelectedCells,
      closeContextMenu,
    } as unknown as Parameters<typeof useDataGridContextMenuActionRouter>[0])

    const openContextMenuSubmenuIds = ref<readonly string[]>([])

    const isContextMenuSubmenuOpen = (id: string): boolean => openContextMenuSubmenuIds.value.includes(id)

    const closeContextMenuSubmenu = (id: string): void => {
      openContextMenuSubmenuIds.value = openContextMenuSubmenuIds.value.filter(candidate => (
        candidate !== id && !candidate.startsWith(`${id}/`)
      ))
    }

    const toggleContextMenuSubmenu = (id: string, ancestorIds: readonly string[] = []): void => {
      if (isContextMenuSubmenuOpen(id)) {
        closeContextMenuSubmenu(id)
        return
      }
      openContextMenuSubmenuIds.value = Array.from(new Set([...ancestorIds, id]))
    }

    const resolveCellActionEntry = (
      item: DataGridCellMenuItemKey,
      actionId: RendererContextMenuActionId,
      disabledItems: ReadonlySet<DataGridCellMenuItemKey>,
      disabledReasons: DataGridCellMenuDisabledReasons,
      actionOptions: ReturnType<typeof resolveDataGridCellMenuActionOptions>,
    ): RendererContextMenuEntry | null => {
      const actionKey = actionId === "paste-values"
        ? "pasteValues"
        : actionId as DataGridCellMenuActionKey
      const option = actionOptions[actionKey]
      if (option?.hidden) {
        return null
      }
      const disabled = disabledItems.has(item) || option?.disabled === true
      return {
        kind: "action",
        id: actionId,
        label: option?.label ?? DEFAULT_CONTEXT_MENU_ACTION_LABELS[actionId],
        disabled,
        title: option?.disabledReason ?? disabledReasons[item],
        actionId,
      }
    }

    const resolveCellCustomEntry = (
      item: DataGridCellMenuCustomItem,
      pathPrefix: string,
      context: {
        zone: "cell" | "range"
        columnKey: string
        rowId: string | null
      },
    ): RendererContextMenuEntry | null => {
      if (item.hidden === true) {
        return null
      }
      const actionPath = pathPrefix.length > 0 ? `${pathPrefix}/${item.key}` : item.key
      const actionId = `custom:${actionPath}`
      const title = item.disabledReason?.trim() || undefined
      if (item.kind === "submenu") {
        const entries = item.items.flatMap(child => {
          const entry = resolveCellCustomEntry(child, actionPath, context)
          return entry ? [entry] : []
        })
        if (entries.length === 0) {
          return null
        }
        return {
          kind: "submenu",
          id: actionId,
          label: item.label,
          disabled: item.disabled === true,
          title,
          entries,
        }
      }
      return {
        kind: "action",
        id: actionId,
        label: item.label,
        disabled: item.disabled === true,
        title,
        onSelect: async () => {
          if (item.disabled === true) {
            return
          }
          await (item as DataGridCellMenuCustomLeafItem).onSelect?.({
            zone: context.zone,
            columnKey: context.columnKey,
            rowId: context.rowId,
            closeMenu: closeContextMenu,
          })
        },
      }
    }

    const resolvePlacedCellMenuGroups = (
      groups: ReadonlyArray<{
        itemKey: DataGridCellMenuItemKey
        entries: readonly RendererContextMenuEntry[]
      }>,
      customItems: readonly DataGridCellMenuCustomItem[],
      context: {
        zone: "cell" | "range"
        columnKey: string
        rowId: string | null
      },
    ): RendererContextMenuEntry[][] => {
      const customGroupsByPlacement = new Map<string, RendererContextMenuEntry[][]>()
      const pushCustomGroup = (placement: string, entry: RendererContextMenuEntry | null) => {
        if (!entry) {
          return
        }
        const current = customGroupsByPlacement.get(placement) ?? []
        current.push([entry])
        customGroupsByPlacement.set(placement, current)
      }
      for (const customItem of customItems) {
        pushCustomGroup(customItem.placement ?? "end", resolveCellCustomEntry(customItem, "", context))
      }
      const placedGroups: RendererContextMenuEntry[][] = [
        ...(customGroupsByPlacement.get("start") ?? []),
      ]
      for (const group of groups) {
        placedGroups.push(...(customGroupsByPlacement.get(`before:${group.itemKey}`) ?? []))
        placedGroups.push([...group.entries])
        placedGroups.push(...(customGroupsByPlacement.get(`after:${group.itemKey}`) ?? []))
      }
      placedGroups.push(...(customGroupsByPlacement.get("end") ?? []))
      return placedGroups.filter(group => group.length > 0)
    }

    const menuEntryGroups = computed(() => {
      if (!contextMenu.value.visible) {
        return [] as RendererContextMenuEntry[][]
      }

      const zone = contextMenu.value.zone as RendererContextMenuZone

      if (zone === "cell" || zone === "range") {
        const columnKey = contextMenu.value.columnKey ?? ""
        if (!props.cellMenu.enabled || !columnKey) {
          return []
        }
        const items = resolveDataGridCellMenuItems(props.cellMenu, columnKey)
        const disabledItems = new Set(resolveDataGridCellMenuDisabledItems(props.cellMenu, columnKey))
        const disabledReasons = resolveDataGridCellMenuDisabledReasons(props.cellMenu, columnKey)
        const labels = resolveDataGridCellMenuLabels(props.cellMenu, columnKey)
        const actionOptions = resolveDataGridCellMenuActionOptions(props.cellMenu, columnKey)
        const customItems = resolveDataGridCellMenuCustomItems(props.cellMenu, columnKey)
        const builtInGroups: Array<{
          itemKey: DataGridCellMenuItemKey
          entries: readonly RendererContextMenuEntry[]
        }> = []
        for (const item of items) {
          const itemActions = CELL_MENU_ACTION_IDS_BY_ITEM[item] ?? []
          const entries: RendererContextMenuEntry[] = itemActions.flatMap(actionId => {
            const entry = resolveCellActionEntry(item, actionId, disabledItems, disabledReasons, actionOptions)
            return entry ? [entry] : []
          })
          if (entries.length === 0) {
            continue
          }
          if (item === "pasteSpecial") {
            const submenuDisabled = disabledItems.has(item) || entries.every(entry => entry.disabled)
            builtInGroups.push({
              itemKey: item,
              entries: [{
                kind: "submenu",
                id: "paste-special-submenu",
                label: labels.pasteSpecial ?? "Paste special",
                disabled: submenuDisabled,
                title: disabledReasons[item] ?? (entries.length === 1 ? entries[0]?.title : undefined),
                entries,
              } satisfies RendererContextMenuEntry],
            })
            continue
          }
          builtInGroups.push({
            itemKey: item,
            entries,
          })
        }
        return resolvePlacedCellMenuGroups(builtInGroups, customItems, {
          zone,
          columnKey,
          rowId: contextMenu.value.rowId == null ? null : String(contextMenu.value.rowId),
        })
      }

      if (zone === "row-index") {
        if (!props.rowIndexMenu.enabled) {
          return []
        }
        const placeholderVisualRowIndex = resolvePlaceholderVisualRowIndex(String(contextMenu.value.rowId ?? ""))
        const items = resolveDataGridRowIndexMenuItems(props.rowIndexMenu)
        const disabledItems = new Set(resolveDataGridRowIndexMenuDisabledItems(props.rowIndexMenu))
        const disabledReasons = resolveDataGridRowIndexMenuDisabledReasons(props.rowIndexMenu)
        const actionOptions = resolveDataGridRowIndexMenuActionOptions(props.rowIndexMenu)
        const groups: RendererContextMenuEntry[][] = []
        for (const item of items) {
          const itemActions = ROW_INDEX_MENU_ACTION_IDS_BY_ITEM[item] ?? []
          const entries: RendererContextMenuEntry[] = itemActions.flatMap(actionId => {
            const actionKey = actionId === "insert-row-above"
              ? "insertAbove"
              : actionId === "insert-row-below"
                ? "insertBelow"
                : actionId === "copy-row"
                  ? "copy"
                  : actionId === "paste-row"
                    ? "paste"
                    : actionId === "delete-selected-rows"
                      ? "deleteSelected"
                      : "cut"
            const option = actionOptions[actionKey as DataGridRowIndexMenuActionKey]
            if (option?.hidden) {
              return []
            }
            const disabled = disabledItems.has(item) || option?.disabled === true
            let nextDisabled = disabled
            let title = option?.disabledReason ?? disabledReasons[item]
            if (
              placeholderVisualRowIndex != null
              && actionId !== "delete-selected-rows"
              && actionId !== "insert-row-above"
              && actionId !== "insert-row-below"
              && actionId !== "paste-row"
            ) {
              nextDisabled = true
              title = title ?? "Placeholder rows must be materialized before this action is available"
            }
            if (
              (actionId === "insert-row-above" || actionId === "insert-row-below")
              && !canInsertRows()
              && !hasDelegatedStructuralRowAction()
            ) {
              nextDisabled = true
              title = title ?? "Row insertion is not supported by the current row model"
            }
            if (actionId === "paste-row" && !canInsertRows()) {
              nextDisabled = true
              title = title ?? "Row insertion is not supported by the current row model"
            }
            if (actionId === "cut-row" && !canMutateRows()) {
              nextDisabled = true
              title = title ?? "Row deletion is not supported by the current row model"
            }
            if (actionId === "delete-selected-rows" && !canMutateRows() && !hasDelegatedStructuralRowAction()) {
              nextDisabled = true
              title = title ?? "Row deletion is not supported by the current row model"
            }
            if (actionId === "delete-selected-rows") {
              const effectiveRowIds = resolveExistingRuntimeDataRowIds(
                resolveSelectedRuntimeRowIds(String(contextMenu.value.rowId ?? "")),
              )
              if (effectiveRowIds.length === 0) {
                nextDisabled = true
                title = title ?? "No deletable rows are selected"
              }
            }
            return [{
              kind: "action",
              id: actionId,
              label: resolveRowIndexMenuLabel(actionId, option?.label),
              disabled: nextDisabled,
              title,
              actionId,
            } satisfies RendererContextMenuEntry]
          })
          if (entries.length > 0) {
            groups.push(entries)
          }
        }
        return groups
      }

      return [] as RendererContextMenuEntry[][]
    })

    const handleViewportContextMenu = (event: MouseEvent): void => {
      if (isTouchGeneratedMouseEvent(event)) {
        return
      }
      viewportContextRouter.dispatchViewportContextMenu(event)
    }

    const focusGridViewport = (): void => {
      const viewport = stageHostRef.value?.querySelector<HTMLElement>(".grid-body-viewport")
      viewport?.focus({ preventScroll: true })
    }

    const scheduleGridViewportFocus = (): void => {
      void nextTick(() => {
        if (typeof window !== "undefined") {
          window.requestAnimationFrame(() => {
            focusGridViewport()
          })
          return
        }
        focusGridViewport()
      })
    }

    const handleContextMenuAction = async (action: RendererContextMenuActionId): Promise<void> => {
      const handled = await contextMenuActionRouter.runContextMenuAction(action as DataGridContextMenuActionId)
      if (handled) {
        focusGridViewport()
        closeContextMenu()
        scheduleGridViewportFocus()
      }
    }

    const handleContextMenuEntrySelect = async (entry: RendererContextMenuEntry): Promise<void> => {
      if (entry.disabled) {
        return
      }
      if (entry.kind === "submenu") {
        return
      }
      if (entry.actionId) {
        await handleContextMenuAction(entry.actionId)
        return
      }
      await entry.onSelect?.()
    }

    const renderContextMenuEntries = (
      entries: readonly RendererContextMenuEntry[],
      ancestorIds: readonly string[] = [],
      depth = 0,
    ): Array<ReturnType<typeof h>> => {
      return entries.flatMap(entry => {
        if (entry.kind === "submenu") {
          const open = isContextMenuSubmenuOpen(entry.id)
          const subtree = open
            ? h("div", {
              class: "datagrid-context-menu__submenu-panel",
              role: "menu",
              "data-datagrid-menu-parent-action": entry.id,
            }, renderContextMenuEntries(entry.entries, [...ancestorIds, entry.id], depth + 1))
            : null
          return [h("div", {
            class: [
              "datagrid-context-menu__submenu",
              open ? "datagrid-context-menu__submenu--open" : null,
            ],
          }, [
            h("button", {
              type: "button",
              class: [
                "datagrid-context-menu__item",
                "datagrid-context-menu__item--submenu",
              ],
              "data-datagrid-menu-action": entry.id,
              "data-datagrid-menu-depth": String(depth),
              "data-datagrid-menu-open": open ? "true" : undefined,
              "aria-haspopup": "menu",
              "aria-expanded": open ? "true" : "false",
              disabled: entry.disabled,
              title: entry.title,
              onClick: () => {
                toggleContextMenuSubmenu(entry.id, ancestorIds)
              },
            }, [
              h("span", entry.label),
              h("span", {
                class: "datagrid-context-menu__submenu-arrow",
                "aria-hidden": "true",
              }, ">"),
            ]),
            ...(subtree ? [subtree] : []),
          ])]
        }
        return [h("button", {
          type: "button",
          class: "datagrid-context-menu__item",
          "data-datagrid-menu-action": entry.id,
          "data-datagrid-menu-depth": String(depth),
          disabled: entry.disabled,
          title: entry.title,
          onClick: () => {
            void handleContextMenuEntrySelect(entry)
          },
        }, entry.label)]
      })
    }

    const renderContextMenu = (): ReturnType<typeof h> | null => {
      if (!contextMenu.value.visible || menuEntryGroups.value.length === 0) {
        return null
      }
      return h("div", {
        ref: contextMenuRef,
        class: "datagrid-context-menu",
        style: contextMenuStyle.value,
        role: "menu",
        tabindex: -1,
        onKeydown: (event: KeyboardEvent) => {
          onContextMenuKeyDown(event, {
            onEscape: () => {
              focusGridViewport()
            },
          })
        },
      }, menuEntryGroups.value.flatMap((group, groupIndex) => {
        const nodes: Array<ReturnType<typeof h>> = []
        if (groupIndex > 0) {
          nodes.push(h("div", {
            class: "datagrid-context-menu__separator",
            "aria-hidden": "true",
          }))
        }
        nodes.push(...renderContextMenuEntries(group))
        return nodes
      }))
    }

    const renderSortingPending = (): ReturnType<typeof h> | null => {
      if (!pendingColumnMenuSort.value) {
        return null
      }
      return h("div", {
        class: "datagrid-app-sort-pending",
        role: "status",
        "aria-live": "polite",
        "aria-label": "Sorting",
      }, [
        h("span", {
          class: "datagrid-app-sort-pending__spinner",
          "aria-hidden": "true",
        }),
        h("span", {
          class: "datagrid-app-sort-pending__label",
        }, "Sorting"),
      ])
    }

    const renderGridStatus = (): ReturnType<typeof h> => h("div", {
      class: "datagrid-app-status",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
      "data-has-message": gridStatusMessage.value ? "true" : "false",
    }, gridStatusMessage.value)

    watch(
      () => contextMenu.value.visible,
      (visible, _previous, onCleanup) => {
        if (!visible) {
          openContextMenuSubmenuIds.value = []
        }
        if (!visible || typeof window === "undefined") {
          return
        }
        const handleWindowPointerDown = (event: MouseEvent) => {
          const target = event.target as Node | null
          if (target && contextMenuRef.value?.contains(target)) {
            return
          }
          closeContextMenu()
        }
        const handleWindowBlur = () => {
          closeContextMenu()
        }
        window.addEventListener("mousedown", handleWindowPointerDown, true)
        window.addEventListener("blur", handleWindowBlur)
        onCleanup(() => {
          window.removeEventListener("mousedown", handleWindowPointerDown, true)
          window.removeEventListener("blur", handleWindowBlur)
        })
      },
    )
    const stageProps = computed(() => ({
      ...tableStageProps.value,
      showHeader: props.showHeader,
      columnResizeHandle: props.columnResizeHandle,
      externalFilterIndicators: props.externalFilterIndicators,
      customOverlays: props.customOverlays,
      emptyState: emptyState.value,
      emptyStateAlignment: props.emptyStateAlignment,
      columns: {
        ...tableStageProps.value.columns,
        columnMenuEnabled: props.columnMenu.enabled,
        filterRowEnabled: props.filterRow,
        filterRowDraftByKey,
        updateFilterRowDraft,
        applyFilterRowDraft,
        cancelFilterRowDraft,
        columnMenuTrigger: props.columnMenu.trigger,
        columnMenuMaxFilterValues: props.columnMenu.maxFilterValues,
        resolveColumnMenuItems,
        resolveColumnMenuDisabledItems,
        resolveColumnMenuDisabledReasons,
        resolveColumnMenuLabels,
        resolveColumnMenuActionOptions,
        resolveColumnMenuCustomItems,
        isColumnFilterActive,
        isColumnGrouped,
        resolveColumnGroupOrder,
        resolveColumnMenuSortDirection,
        resolveColumnMenuSelectedTokens: resolveCurrentValueFilterTokens,
        applyColumnMenuSort,
        applyColumnMenuPin,
        applyColumnMenuGroupBy,
        applyColumnMenuFilter,
        clearColumnMenuFilter,
        resolveColumnMenuCondition,
        applyColumnMenuCondition,
        clearColumnMenuCondition,
        activeColumnMenu: activeColumnMenu.value,
        openColumnMenu,
        closeColumnMenu,
      },
      rows: {
        ...tableStageProps.value.rows,
        sourceRows: props.rows,
        rowHover: props.rowHover,
        stripedRows: props.stripedRows,
      },
    }))
    const toolbarModules = computed<readonly DataGridAppToolbarModule[]>(() => {
      const modules: DataGridAppToolbarModule[] = []
      if (groupByToolbarLevels.value.length > 0) {
        modules.push({
          key: "group-by-levels",
          component: DataGridGroupByToolbar as Component,
          props: {
            levels: groupByToolbarLevels.value,
            onRemove: removeGroupByField,
          },
        })
      }
      if (props.history.enabled && props.history.controls === "toolbar") {
        modules.push({
          key: "history-undo",
          component: DataGridHistoryToolbarButton as Component,
          props: {
            action: "undo",
            label: props.toolbarLayout?.undo?.label ?? "Undo",
            presentation: props.toolbarLayout?.undo?.presentation ?? "label",
            disabled: !historyController.canUndo(),
            onTrigger: () => historyController.runHistoryAction("undo"),
          },
        })
        modules.push({
          key: "history-redo",
          component: DataGridHistoryToolbarButton as Component,
          props: {
            action: "redo",
            label: props.toolbarLayout?.redo?.label ?? "Redo",
            presentation: props.toolbarLayout?.redo?.presentation ?? "label",
            disabled: !historyController.canRedo(),
            onTrigger: () => historyController.runHistoryAction("redo"),
          },
        })
      }
      if (props.xlsxExport) {
        const exportOptions = typeof props.xlsxExport === "object" ? props.xlsxExport : {}
        modules.push({
          key: "export-xlsx",
          component: DataGridXlsxExportToolbarButton as Component,
          props: {
            label: exportOptions.buttonLabel ?? "Export XLSX",
            onExport: (signal: AbortSignal, onProgress: (progress: DataGridXlsxExportProgress) => void) =>
              exportDataGridXlsx(props.runtime.api, {
                ...exportOptions,
                headerFillColor: exportOptions.headerFillColor ?? resolveDataGridThemeTokens(props.theme).headerBackgroundColor,
                headerFontColor: exportOptions.headerFontColor ?? resolveDataGridThemeTokens(props.theme).headerTextColor,
                signal,
                onProgress,
              }),
          },
        })
      }
      if (props.columnLayout.enabled) {
        modules.push({
          key: "column-layout",
          component: DataGridColumnLayoutPopover as Component,
          props: {
            isOpen: isColumnLayoutPanelOpen.value,
            items: columnLayoutPanelItems.value,
            buttonLabel: props.columnLayout.buttonLabel,
            labels: props.columnLayout.labels,
            active: false,
            onOpen: openColumnLayoutPanel,
            onToggleVisibility: updateColumnVisibility,
            onMoveUp: moveColumnUp,
            onMoveDown: moveColumnDown,
            onMoveToPosition: (payload: { key: string; targetKey: string; placement: "before" | "after" }) => {
              moveColumnToPosition(payload.key, payload.targetKey, payload.placement)
            },
            onApply: applyColumnLayoutPanel,
            onCancel: cancelColumnLayoutPanel,
          },
        })
      }
      if (props.quickFilter.enabled) {
        modules.push({
          key: "quick-filter",
          component: DataGridQuickFilterInput as Component,
          props: {
            value: quickFilterDraft.value,
            placeholder: props.quickFilter.placeholder,
            active: Boolean(activeQuickFilterQuery.value || quickFilterDraft.value.trim()),
            dirty: isQuickFilterDraftDirty.value,
            manual: props.quickFilter.applyMode === "manual",
            onUpdateValue: updateQuickFilterQuery,
            onApply: applyQuickFilterDraft,
            onClear: clearQuickFilter,
          },
        })
      }
      if (props.advancedFilter.enabled) {
        modules.push({
          key: "advanced-filter",
          component: DataGridAdvancedFilterPopover as Component,
          props: {
            isOpen: isAdvancedFilterPanelOpen.value,
            clauses: advancedFilterDraftClauses.value,
            columns: advancedFilterColumns.value,
            appliedFilterSummaryItems: activeFilterSummaryItems.value,
            hasAnyFilters: hasActiveFilters.value,
            buttonLabel: props.advancedFilter.buttonLabel,
            labels: props.advancedFilter.labels,
            active: hasActiveFilters.value,
            showActiveIcon: hasActiveFilters.value,
            onOpen: handleOpenAdvancedFilterPanel,
            onAdd: addAdvancedFilterClause,
            onRemove: removeAdvancedFilterClause,
            onUpdateClause: updateAdvancedFilterClause,
            onApply: applyAdvancedFilterPanel,
            onCancel: cancelAdvancedFilterPanel,
            onResetAll: resetAllFilters,
          },
        })
      }
      if (props.findReplace.enabled) {
        modules.push({
          key: "find-replace",
          component: DataGridFindReplacePopover as Component,
          props: {
            isOpen: findReplace.isPanelOpen.value,
            findText: findReplace.findText.value,
            replaceText: findReplace.replaceText.value,
            matchCase: findReplace.matchCase.value,
            statusText: findReplace.statusText.value,
            buttonLabel: props.findReplace.buttonLabel,
            active: findReplace.active.value,
            canFind: findReplace.canFind.value,
            canReplaceCurrent: findReplace.canReplaceCurrent.value,
            canReplaceAll: findReplace.canReplaceAll.value,
            onOpen: findReplace.openPanel,
            onCancel: findReplace.closePanel,
            onUpdateFindText: findReplace.updateFindText,
            onUpdateReplaceText: findReplace.updateReplaceText,
            onUpdateMatchCase: findReplace.updateMatchCase,
            onFindNext: findReplace.findNext,
            onFindPrevious: findReplace.findPrevious,
            onReplaceCurrent: findReplace.replaceCurrent,
            onReplaceAll: findReplace.replaceAll,
          },
        })
      }
      if (props.aggregations.enabled && props.mode !== "pivot") {
        modules.push({
          key: "aggregations",
          component: DataGridAggregationsPopover as Component,
          props: {
            isOpen: isAggregationsPanelOpen.value,
            basis: aggregationBasis.value,
            items: aggregationPanelItems.value,
            buttonLabel: props.aggregations.buttonLabel,
            active: aggregationGroupingEnabled.value && (
              isAggregationsPanelOpen.value || Boolean(currentAggregationModel.value?.columns.length)
            ),
            disabled: !aggregationGroupingEnabled.value,
            disabledReason: aggregationGroupingEnabled.value
              ? ""
              : "Aggregations require an active group-by model.",
            onOpen: openAggregationsPanel,
            onUpdateBasis: updateAggregationBasis,
            onToggleColumn: toggleAggregationColumn,
            onUpdateOp: updateAggregationOp,
            onClear: clearAggregationsPanel,
            onApply: applyAggregationsPanel,
            onCancel: cancelAggregationsPanel,
          },
        })
      }
      return [...modules, ...props.toolbarModules].map(normalizeToolbarModule)
    })

    watch(
      toolbarModules,
      nextModules => {
        props.reportToolbarModules?.(nextModules)
      },
      { immediate: true, flush: "post" },
    )

    const effectiveToolbarPlacement = computed<DataGridToolbarPlacement>(() => {
      if (props.viewMode === "gantt" && props.chrome.toolbarPlacement === "integrated") {
        return "stacked"
      }
      return props.chrome.toolbarPlacement
    })

    const renderToolbarInternally = computed(() => {
      return toolbarModules.value.length > 0 && effectiveToolbarPlacement.value !== "hidden"
    })

    const renderToolbarStacked = computed(() => {
      return renderToolbarInternally.value && effectiveToolbarPlacement.value === "stacked"
    })

    const renderToolbarIntegrated = computed(() => {
      return renderToolbarInternally.value && effectiveToolbarPlacement.value === "integrated"
    })

    return () => h("div", {
      class: [
        "datagrid-app-layout",
        `datagrid-app-layout--toolbar-${effectiveToolbarPlacement.value}`,
        `datagrid-app-layout--density-${props.chrome.density}`,
        props.layoutMode === "auto-height"
          ? "datagrid-app-layout--auto-height"
          : "datagrid-app-layout--fill",
      ],
      style: gridChromeStyle.value,
    }, [
      renderToolbarStacked.value
        ? h(DataGridModuleHost as Component, {
          modules: toolbarModules.value,
          variant: "standalone",
          theme: props.theme,
          chrome: props.chrome,
          toolbarLayout: props.toolbarLayout,
        })
        : null,
      h("div", {
        class: [
          "datagrid-app-workspace",
          props.layoutMode === "auto-height"
            ? "datagrid-app-workspace--auto-height"
            : "datagrid-app-workspace--fill",
        ],
      }, [
        renderToolbarIntegrated.value
          ? h("div", {
            class: [
              "datagrid-app-stage-surface",
              props.layoutMode === "auto-height"
                ? "datagrid-app-stage-surface--auto-height"
                : "datagrid-app-stage-surface--fill",
              "datagrid-app-stage-surface--integrated",
            ],
          }, [
            h(DataGridModuleHost as Component, {
              modules: toolbarModules.value,
              variant: "integrated",
              theme: props.theme,
              chrome: props.chrome,
              toolbarLayout: props.toolbarLayout,
            }),
            h("div", {
              class: [
                "datagrid-app-stage",
                "datagrid-app-stage--integrated",
                {
                  "datagrid-app-stage--sorting-pending": pendingColumnMenuSort.value !== null,
                },
                props.layoutMode === "auto-height"
                  ? "datagrid-app-stage--auto-height"
                  : "datagrid-app-stage--fill",
              ],
              ref: stageHostRef,
            }, [
              props.viewMode === "gantt" && ganttStage
                ? h(ganttStage as Component, {
                  stageContext: tableStageContext,
                  runtime: props.runtime,
                  gantt: props.gantt,
                  baseRowHeight: normalizedBaseRowHeight.value,
                  rowVersion: rowVersion.value,
                })
                : h(DataGridTableStage as Component, {
                  ...stageProps.value,
                  stageContext: tableStageContext,
                  onViewportContextMenu: handleViewportContextMenu,
                }, props.emptyStateRenderer
                  ? {
                    "empty-state": (slotProps: { state: DataGridEmptyStateProps }) => props.emptyStateRenderer?.(slotProps.state),
                  }
                  : undefined),
              renderSortingPending(),
              renderGridStatus(),
              renderContextMenu(),
            ]),
          ])
          : h("div", {
            class: [
              "datagrid-app-stage",
              {
                "datagrid-app-stage--sorting-pending": pendingColumnMenuSort.value !== null,
              },
              props.layoutMode === "auto-height"
                ? "datagrid-app-stage--auto-height"
                : "datagrid-app-stage--fill",
            ],
            ref: stageHostRef,
          }, [
            props.viewMode === "gantt" && ganttStage
              ? h(ganttStage as Component, {
                stageContext: tableStageContext,
                runtime: props.runtime,
                gantt: props.gantt,
                baseRowHeight: normalizedBaseRowHeight.value,
                rowVersion: rowVersion.value,
              })
              : h(DataGridTableStage as Component, {
                  ...stageProps.value,
                  stageContext: tableStageContext,
                  onViewportContextMenu: handleViewportContextMenu,
                }, props.emptyStateRenderer
                  ? {
                    "empty-state": (slotProps: { state: DataGridEmptyStateProps }) => props.emptyStateRenderer?.(slotProps.state),
                  }
                  : undefined),
            renderSortingPending(),
            renderGridStatus(),
            renderContextMenu(),
          ]),
        props.inspectorPanel
          ? h("aside", {
            class: "datagrid-app-inspector-shell",
          }, [
            h(props.inspectorPanel.component, {
              ...(props.inspectorPanel.props ?? {}),
            }),
          ])
          : null,
      ]),
    ])
  },
})
