import { computed, nextTick, ref, watch, type ComputedRef, type CSSProperties, type Ref } from "vue"
import type {
  DataGridFilterSnapshot,
  DataGridGroupBySpec,
  DataGridGroupExpansionSnapshot,
  DataGridPaginationSnapshot,
  DataGridRowNode,
  DataGridRowModel,
  DataGridColumnSnapshot,
  DataGridRowSelectionSnapshot,
  DataGridSelectionSnapshot,
  DataGridSortState,
  UseDataGridRuntimeResult,
} from "@affino/datagrid-vue/headless"
import {
  DATA_GRID_VIRTUAL_SELECTION_MAX_SCAN_ROWS,
  buildDataGridSelectionProjectionIdentity,
  collectDataGridSelectionLoadedCoverage,
  createDataGridVirtualSelectionMetadata,
} from "@affino/datagrid-vue/headless"
import type { DataGridCopyRange } from "@affino/datagrid-vue/advanced"
import {
  createDataGridAppRowHeightMetrics,
  type DataGridAppHistoryRestorationState,
  type DataGridAppPasteOptions,
  type DataGridAppServerClipboardOperations,
  type UseDataGridAppClipboardOptions,
  useDataGridAppActiveCellViewport,
  useDataGridAppCellSelection,
  useDataGridAppClipboard,
  useDataGridAppHeaderResize,
  useDataGridAppInlineEditing,
  useDataGridAppInteractionController,
  useDataGridAppRowPresentation,
  useDataGridAppRowSizing,
  useDataGridAppViewport,
  useDataGridAppRuntimeSync,
  useDataGridAppViewportLifecycle,
} from "@affino/datagrid-vue/app"
import type { DataGridClipboardPasteResult } from "../dataGridClipboardPasteResult"
import type { DataGridCellEditablePredicate } from "../dataGridEditability"
import type { DataGridHistoryController } from "../dataGridHistory"
import type {
  DataGridColumnMenuActionOptions,
  DataGridColumnMenuCustomItem,
  DataGridColumnMenuDisabledReasons,
  DataGridColumnMenuItemKey,
  DataGridColumnMenuItemLabels,
  DataGridColumnMenuTriggerMode,
} from "../overlays/dataGridColumnMenu"
import type { DataGridLayoutMode } from "../config/dataGridLayout"
import type { StickyGroupRowsOptions } from "../config/dataGridStickyGroupRows"
import type { DataGridAuthoredRendererPolicy } from "../config/dataGridRendererPolicy"
import type { DataGridPlaceholderRowsOptions } from "../config/dataGridPlaceholderRows"
import type { DataGridVirtualizationOptions } from "../config/dataGridVirtualization"
import type { DataGridRowHeaderAction } from "../config/dataGridRowSelection"
import type { DataGridTableStageContext } from "./dataGridTableStageContext"
import { useDataGridTableStageBindings } from "./useDataGridTableStageBindings"
import { useDataGridTableStageCellIo } from "./useDataGridTableStageCellIo"
import { useDataGridTableStageColumns } from "./useDataGridTableStageColumns"
import { useDataGridTableStageFillAction } from "./useDataGridTableStageFillAction"
import { useDataGridTableStagePlaceholderRows } from "./useDataGridTableStagePlaceholderRows"
import type { DataGridTableStageHistoryAdapter } from "./useDataGridTableStageHistory"
import { useDataGridTableStageHistory } from "./useDataGridTableStageHistory"
import { useDataGridTableStageRowSelection } from "./useDataGridTableStageRowSelection"
import { useDataGridTableStageScrollSync } from "./useDataGridTableStageScrollSync"
import { useDataGridTableStageViewportKeyboard } from "./useDataGridTableStageViewportKeyboard"
import { useDataGridTableStageVisualSelection } from "./useDataGridTableStageVisualSelection"
import { resolveDataGridTableStageAutoSizeRows } from "./dataGridTableStageAutoSizeRows"
import { resolveKeyboardColumnWidth } from "./dataGridKeyboardColumnResize"
import { resolveDataGridIndexColumnWidth } from "../config/dataGridIndexColumn"
import type {
  DataGridActiveColumnMenuState,
  DataGridColumnMenuOpenReason,
  DataGridColumnMenuValueEntriesResult,
  DataGridHeaderFilterDraft,
  DataGridTableRow,
  DataGridTableStageCellClass,
  DataGridTableStageCenterPaneDiagnostics,
  DataGridTableStageCustomOverlay,
  DataGridTableStageProps,
} from "./dataGridTableStage.types"

const DEFAULT_COLUMN_WIDTH = 140
const MIN_COLUMN_WIDTH = 80
const MIN_ROW_HEIGHT = 24
const AUTO_RESIZE_SAMPLE_LIMIT = 400

export type { DataGridTableStageHistoryAdapter } from "./useDataGridTableStageHistory"

interface DataGridAppFillProjectionContext {
  sortModel: readonly DataGridSortState[]
  filterModel: DataGridFilterSnapshot | null
  groupBy: DataGridGroupBySpec | null
  groupExpansion: DataGridGroupExpansionSnapshot
  treeData: null
  pivot: null
  pagination: DataGridPaginationSnapshot
}

interface DataGridAppResolveFillBoundaryRequest {
  direction: "up" | "down" | "left" | "right"
  baseRange: DataGridCopyRange
  fillColumns: readonly string[]
  referenceColumns: readonly string[]
  projection: DataGridAppFillProjectionContext
  startRowIndex: number
  startColumnIndex: number
  limit?: number | null
}

interface DataGridAppResolveFillBoundaryResult {
  endRowIndex: number | null
  endRowId?: string | number | null
  boundaryKind: "data-end" | "gap" | "cache-boundary" | "projection-end" | "unresolved"
  scannedRowCount?: number
  truncated?: boolean
  revision?: string | null
  projectionHash?: string | null
  boundaryToken?: string | null
}

interface DataGridAppFillOperationRecord {
  operationId: string
  revision?: string | number | null
  affectedRange: DataGridCopyRange | null
  mode: DataGridFillBehavior
}

type DataGridAppServerFillInvalidation =
  | { kind: "range"; range: DataGridCopyRange; reason?: string }
  | { kind: "rows"; rowIds: readonly (string | number)[]; reason?: string }

type DataGridAppServerFillRefreshPayload =
  | DataGridCopyRange
  | DataGridAppServerFillInvalidation
  | null

type DataGridAppServerFillState = "committed" | "undone" | null

type DataGridFillBehavior = "copy" | "series"

interface DataGridTableStageRenderedBodyViewport {
  startRow: number
  endRow: number
}

type DataGridTableStageBodyRuntime<TRow extends Record<string, unknown>> = {
  api: UseDataGridRuntimeResult<TRow>["api"]
  rowModel?: UseDataGridRuntimeResult<TRow>["rowModel"]
  syncBodyRowsInRange: UseDataGridRuntimeResult<TRow>["syncBodyRowsInRange"]
  setViewportRange: UseDataGridRuntimeResult<TRow>["setViewportRange"]
  setRows?: UseDataGridRuntimeResult<TRow>["setRows"]
  rowPartition: UseDataGridRuntimeResult<TRow>["rowPartition"]
  virtualWindow: UseDataGridRuntimeResult<TRow>["virtualWindow"]
  columnSnapshot: UseDataGridRuntimeResult<TRow>["columnSnapshot"]
  setVirtualWindowRange?: (range: { start: number; end: number }) => void
  getViewportPosition?: UseDataGridRuntimeResult<TRow>["getViewportPosition"]
  setViewportPosition?: UseDataGridRuntimeResult<TRow>["setViewportPosition"]
  scrollToRow?: UseDataGridRuntimeResult<TRow>["scrollToRow"]
  scrollToColumn?: UseDataGridRuntimeResult<TRow>["scrollToColumn"]
  scrollToCell?: UseDataGridRuntimeResult<TRow>["scrollToCell"]
} & {
  getBodyRowAtIndex: (rowIndex: number) => DataGridRowNode<TRow> | null
  resolveBodyRowIndexById: (rowId: string | number) => number
}

type DataGridLoadedRowIntervalProvider = {
  getLoadedRowIntervals?: (range: { start: number; end: number }) => readonly { start: number; end: number }[]
}

export interface UseDataGridTableStageRuntimeOptions<TRow extends Record<string, unknown>> {
  stickyGroupRows?: Ref<StickyGroupRowsOptions>
  hasGrouping?: Ref<boolean>
  mode: Ref<"base" | "tree" | "pivot" | "worker">
  layoutMode: Ref<DataGridLayoutMode>
  minRows: Ref<number | null>
  maxRows: Ref<number | null>
  placeholderRows: Ref<DataGridPlaceholderRowsOptions<TRow>>
  enableFillHandle: Ref<boolean>
  enableRangeMove: Ref<boolean>
  enableCellSelection?: Ref<boolean>
  rows: Ref<readonly TRow[]>
  sourceRows?: Ref<readonly TRow[]>
  resolveSourceRowId?: (row: TRow, index: number) => string | number | null | undefined
  onGroupToggle?: (row: DataGridRowNode<TRow>, wasExpanded: boolean) => void
  runtime: DataGridTableStageBodyRuntime<TRow>
  runtimeRowModel?: {
    subscribe: UseDataGridRuntimeResult<TRow>["rowModel"]["subscribe"]
    getSnapshot: UseDataGridRuntimeResult<TRow>["rowModel"]["getSnapshot"]
    getRow?: DataGridRowModel<TRow>["getRow"]
    getRowCount?: DataGridRowModel<TRow>["getRowCount"]
    getRowsInRange?: DataGridRowModel<TRow>["getRowsInRange"]
    getLoadedRowIntervals?: DataGridRowModel<TRow>["getLoadedRowIntervals"]
    dataSource?: {
      resolveFillBoundary?: (
        request: DataGridAppResolveFillBoundaryRequest,
      ) => Promise<DataGridAppResolveFillBoundaryResult> | DataGridAppResolveFillBoundaryResult
      commitFillOperation?: (request: {
        operationId?: string | null
        revision?: string | number | null
        baseRevision?: string | null
        projectionHash?: string | null
        boundaryToken?: string | null
        projection: DataGridAppFillProjectionContext
        sourceRange: DataGridCopyRange
        targetRange: DataGridCopyRange
        sourceRowIds?: readonly (string | number)[]
        targetRowIds?: readonly (string | number)[]
        fillColumns: readonly string[]
        referenceColumns: readonly string[]
        mode: DataGridFillBehavior
        metadata?: { origin?: "drag-fill" | "double-click-fill" | "menu-reapply"; behaviorSource?: "default" | "explicit" } | null
      }) => Promise<{ operationId: string; revision?: string | number | null; affectedRowCount: number; affectedCellCount?: number; invalidation?: { kind: "range"; range: DataGridCopyRange; reason?: string } | null; warnings?: readonly string[] } | null>
      executeOperation?: (request: Record<string, unknown>) => Promise<Record<string, unknown>> | Record<string, unknown>
      undoFillOperation?: (request: {
        operationId: string
        revision?: string | number | null
        projection: DataGridAppFillProjectionContext
      }) => Promise<{ operationId: string; revision?: string | number | null; invalidation?: { kind: "range"; range: DataGridCopyRange; reason?: string } | null; warnings?: readonly string[] } | null>
      redoFillOperation?: (request: {
        operationId: string
        revision?: string | number | null
        projection: DataGridAppFillProjectionContext
      }) => Promise<{ operationId: string; revision?: string | number | null; invalidation?: { kind: "range"; range: DataGridCopyRange; reason?: string } | null; warnings?: readonly string[] } | null>
    }
    rowModel?: {
      dataSource?: {
        resolveFillBoundary?: (
          request: DataGridAppResolveFillBoundaryRequest,
        ) => Promise<DataGridAppResolveFillBoundaryResult> | DataGridAppResolveFillBoundaryResult
        commitFillOperation?: (request: {
          operationId?: string | null
          revision?: string | number | null
          baseRevision?: string | null
          projectionHash?: string | null
          boundaryToken?: string | null
          projection: DataGridAppFillProjectionContext
          sourceRange: DataGridCopyRange
          targetRange: DataGridCopyRange
          sourceRowIds?: readonly (string | number)[]
          targetRowIds?: readonly (string | number)[]
          fillColumns: readonly string[]
          referenceColumns: readonly string[]
          mode: DataGridFillBehavior
          metadata?: { origin?: "drag-fill" | "double-click-fill" | "menu-reapply"; behaviorSource?: "default" | "explicit" } | null
        }) => Promise<{ operationId: string; revision?: string | number | null; affectedRowCount: number; affectedCellCount?: number; invalidation?: { kind: "range"; range: DataGridCopyRange; reason?: string } | null; warnings?: readonly string[] } | null>
        executeOperation?: (request: Record<string, unknown>) => Promise<Record<string, unknown>> | Record<string, unknown>
        undoFillOperation?: (request: {
          operationId: string
          revision?: string | number | null
          projection: DataGridAppFillProjectionContext
        }) => Promise<{ operationId: string; revision?: string | number | null; invalidation?: { kind: "range"; range: DataGridCopyRange; reason?: string } | null; warnings?: readonly string[] } | null>
        redoFillOperation?: (request: {
          operationId: string
          revision?: string | number | null
          projection: DataGridAppFillProjectionContext
        }) => Promise<{ operationId: string; revision?: string | number | null; invalidation?: { kind: "range"; range: DataGridCopyRange; reason?: string } | null; warnings?: readonly string[] } | null>
      }
    }
  } | null
  rowVersion: Ref<number>
  totalRuntimeRows: Ref<number>
  visibleColumns: Ref<readonly DataGridColumnSnapshot[]>
  rowRenderMode: Ref<"virtualization" | "pagination">
  rowHeightMode: Ref<"fixed" | "auto">
  rendererPolicy?: Ref<DataGridAuthoredRendererPolicy | undefined>
  normalizedBaseRowHeight: Ref<number>
  selectionSnapshot: Ref<DataGridSelectionSnapshot | null>
  selectionAnchor: Ref<unknown>
  syncSelectionSnapshotFromRuntime: () => void
  rowSelectionSnapshot: Ref<DataGridRowSelectionSnapshot | null>
  rowHover?: Ref<boolean>
  stripedRows?: Ref<boolean>
  chromeSignature?: Ref<string | undefined>
  showRowIndex?: Ref<boolean>
  indexColumnStyle?: Ref<CSSProperties | undefined>
  showRowSelection?: Ref<boolean>
  rowSelectionColumnWidth?: Ref<number>
  rowHeaderAction?: Ref<DataGridRowHeaderAction>
  isRowSelectable?: (row: DataGridRowNode<TRow>) => boolean
  isRowInPendingClipboardCut?: (row: import("@affino/datagrid-vue/headless").DataGridRowNode<TRow>) => boolean
  syncRowSelectionSnapshotFromRuntime?: () => void
  flushRowSelectionSnapshotUpdates?: () => void
  firstColumnKey: Ref<string>
  columnFilterTextByKey: Ref<Record<string, string>>
  filterRowEnabled?: Ref<boolean>
  filterRowDraftByKey?: Ref<Record<string, DataGridHeaderFilterDraft>>
  updateFilterRowDraft?: (columnKey: string, draft: DataGridHeaderFilterDraft) => void
  applyFilterRowDraft?: (columnKey: string) => void
  cancelFilterRowDraft?: (columnKey: string) => void
  virtualization: Ref<DataGridVirtualizationOptions>
  reorderColumnsByHeader?: (payload: {
    sourceColumnKey: string
    targetColumnKey: string
    placement: "before" | "after"
  }) => boolean
  toggleSortForColumn: (columnKey: string, additive?: boolean) => void
  handleHeaderColumnClick?: (columnKey: string, options: { additive: boolean; extend: boolean }) => void
  sortIndicator: (columnKey: string) => string
  setColumnFilterText: (columnKey: string, value: string) => void
  columnMenuEnabled?: Ref<boolean>
  columnMenuTrigger?: Ref<DataGridColumnMenuTriggerMode>
  columnMenuValueFilterEnabled?: Ref<boolean>
  columnMenuValueFilterRowLimit?: Ref<number>
  columnMenuMaxFilterValues?: Ref<number>
  resolveColumnMenuItems?: (columnKey: string) => readonly DataGridColumnMenuItemKey[]
  resolveColumnMenuDisabledItems?: (columnKey: string) => readonly DataGridColumnMenuItemKey[]
  resolveColumnMenuDisabledReasons?: (columnKey: string) => DataGridColumnMenuDisabledReasons
  resolveColumnMenuLabels?: (columnKey: string) => DataGridColumnMenuItemLabels
  resolveColumnMenuActionOptions?: (columnKey: string) => DataGridColumnMenuActionOptions
  resolveColumnMenuCustomItems?: (columnKey: string) => readonly DataGridColumnMenuCustomItem[]
  isColumnFilterActive?: (columnKey: string) => boolean
  isColumnGrouped?: (columnKey: string) => boolean
  resolveColumnGroupOrder?: (columnKey: string) => number | null
  resolveColumnMenuSortDirection?: (columnKey: string) => "asc" | "desc" | null
  resolveColumnMenuSelectedTokens?: (columnKey: string) => readonly string[]
  resolveColumnMenuValueEntries?: (columnKey: string, search?: string) => DataGridColumnMenuValueEntriesResult
  applyColumnMenuSort?: (columnKey: string, direction: "asc" | "desc" | null) => void
  applyColumnMenuPin?: (columnKey: string, pin: import("@affino/datagrid-vue/headless").DataGridColumnPin) => void
  applyColumnMenuGroupBy?: (columnKey: string, grouped: boolean) => void
  applyColumnMenuFilter?: (columnKey: string, tokens: readonly string[]) => void
  clearColumnMenuFilter?: (columnKey: string) => void
  resolveColumnMenuCondition?: (columnKey: string) => { operator: string; formula?: string; formula2?: string } | null
  applyColumnMenuCondition?: (columnKey: string, condition: { operator: string; formula?: string; formula2?: string }) => void
  clearColumnMenuCondition?: (columnKey: string) => void
  activeColumnMenu?: Ref<DataGridActiveColumnMenuState | null>
  openColumnMenu?: (columnKey: string, anchorEl: HTMLElement, reason: DataGridColumnMenuOpenReason) => void
  closeColumnMenu?: () => void
  onCellEdit?: (payload: {
    rowId: string | number
    columnKey: string
    oldValue: unknown
    newValue: unknown
    patch: {
      rowId: string | number
      data: Partial<TRow>
    }
  }) => void
  applyRowHeightSettings: () => void
  cloneRowData: (row: TRow) => TRow
  readClipboardCell?: (row: DataGridRowNode<TRow>, columnKey: string) => string
  readSelectionCell?: (row: DataGridRowNode<TRow>, columnKey: string) => unknown
  applyClipboardEdits?: (
    range: DataGridCopyRange,
    matrix: string[][],
    options?: { recordHistory?: boolean },
  ) => number
  buildFillMatrixFromRange?: (range: DataGridCopyRange) => string[][]
  buildPasteSpecialMatrixFromRange?: (
    range: DataGridCopyRange,
    mode: "values",
  ) => string[][]
  applyRangeMove?: (baseRange: DataGridCopyRange, targetRange: DataGridCopyRange) => boolean | Promise<boolean>
  isCellEditable?: DataGridCellEditablePredicate<TRow>
  history?: DataGridTableStageHistoryAdapter
  historyEnabled?: Ref<boolean>
  historyMaxDepth?: Ref<number | undefined>
  historyShortcuts?: Ref<false | "grid" | "window">
  isContextMenuVisible?: () => boolean
  closeContextMenu?: () => void
  openContextMenuFromCurrentCell?: () => void
  clearExternalPendingClipboardOperation?: () => boolean
  reportFillWarning?: (message: string) => void
  reportClipboardPasteResult?: (result: DataGridClipboardPasteResult) => void
  reportCenterPaneDiagnostics?: (payload: DataGridTableStageCenterPaneDiagnostics) => void
  reportFillPlumbingState?: (layer: string, present: boolean) => void
  reportFillPlumbingDetail?: (layer: string, value: string) => void
  runRowIndexKeyboardAction?: (
    action: "insert-row-above" | "copy-row" | "cut-row" | "paste-row" | "delete-selected-rows" | "open-row-menu",
    rowId: string | number,
  ) => Promise<boolean> | boolean
  reorderRowsByIndex?: (payload: {
    sourceRowId: string | number
    targetRowId: string | number
    placement: "before" | "after"
  }) => boolean
  cellClass?: (
    row: DataGridTableRow<TRow>,
    rowIndex: number,
    column: DataGridColumnSnapshot,
    columnIndex: number,
  ) => DataGridTableStageCellClass | null | undefined
  cellStyle?: (
    row: DataGridTableRow<TRow>,
    rowIndex: number,
    column: DataGridColumnSnapshot,
    columnIndex: number,
  ) => CSSProperties | null | undefined
}

export interface UseDataGridTableStageRuntimeResult<TRow extends Record<string, unknown>> {
  tableStageProps: ComputedRef<DataGridTableStageProps<TRow>>
  tableStageContext: DataGridTableStageContext<TRow>
  historyController: DataGridHistoryController
  syncViewportFromDom: () => void
  copySelectedCells: (trigger?: "keyboard" | "context-menu") => Promise<boolean>
  pasteSelectedCells: (
    trigger?: "keyboard" | "context-menu",
    options?: DataGridAppPasteOptions,
  ) => Promise<boolean>
  cutSelectedCells: (trigger?: "keyboard" | "context-menu") => Promise<boolean>
  clearSelectedCells: (trigger?: "keyboard" | "context-menu") => Promise<boolean>
  captureHistorySnapshot: () => unknown
  captureHistorySnapshotForRowIds: (rowIds: readonly (string | number)[]) => unknown
  recordHistoryIntentTransaction: (
    descriptor: { intent: string; label: string; affectedRange?: DataGridCopyRange | null },
    beforeSnapshot: unknown,
  ) => void
  revealCellInComfortZone: (rowIndex: number, columnIndex: number, options?: { focus?: boolean }) => Promise<void>
  isInteractionActive: ComputedRef<boolean>
  cancelTransientInteractions: () => boolean
}

type StageInteractionControllerResult<TRow extends Record<string, unknown>> =
  ReturnType<typeof useDataGridAppInteractionController<TRow, unknown>> & {
    handleRowIndexKeydown: (
      event: KeyboardEvent,
      row: import("@affino/datagrid-vue/headless").DataGridRowNode<TRow>,
      rowOffset: number,
    ) => void
    clearSelectedCells: (trigger?: "keyboard" | "context-menu") => Promise<boolean>
}

export function useDataGridTableStageRuntime<
  TRow extends Record<string, unknown>,
>(
  options: UseDataGridTableStageRuntimeOptions<TRow>,
): UseDataGridTableStageRuntimeResult<TRow> {
  const syncRowSelectionSnapshotFromRuntime = options.syncRowSelectionSnapshotFromRuntime ?? (() => undefined)
  const flushRowSelectionSnapshotUpdates = options.flushRowSelectionSnapshotUpdates ?? (() => undefined)
  const rowSelectionSnapshotRef = options.rowSelectionSnapshot ?? ref<DataGridRowSelectionSnapshot | null>(null)
  const latestRenderedBodyViewport = ref<DataGridTableStageRenderedBodyViewport | null>(null)
  const activeColumnMenu = options.activeColumnMenu ?? ref<DataGridActiveColumnMenuState | null>(null)
  const openColumnMenu = options.openColumnMenu ?? ((
    columnKey: string,
    anchorEl: HTMLElement,
    reason: DataGridColumnMenuOpenReason,
  ): void => {
    activeColumnMenu.value = {
      columnId: columnKey,
      anchorEl,
      reason,
    }
  })
  const closeColumnMenu = options.closeColumnMenu ?? (() => {
    activeColumnMenu.value = null
  })
  const activeColumnMenuLayoutSignature = computed(() => options.visibleColumns.value.map(column => [
    column.key,
    column.pin,
    column.visible === false ? "hidden" : "visible",
    column.width ?? "",
  ].join(":")).join("|"))
  watch(activeColumnMenuLayoutSignature, () => {
    if (activeColumnMenu.value) {
      closeColumnMenu()
    }
  })
  const showRowIndex = computed(() => options.showRowIndex?.value !== false)
  const totalBodyRows = computed(() => options.runtime.rowPartition.value.bodyRowCount)
  const placeholderRows = useDataGridTableStagePlaceholderRows<TRow>({
    runtime: options.runtime,
    sourceRows: options.sourceRows ?? options.rows,
    totalBodyRows,
    placeholderRows: options.placeholderRows,
    cloneRowData: options.cloneRowData,
  })
  const totalSelectableRows = computed(() => Math.max(0, placeholderRows.totalVisualRows.value))
  const totalInteractiveRows = computed(() => {
    return Math.max(
      0,
      options.runtime.rowPartition.value.pinnedTopRows.length
      + totalSelectableRows.value
      + options.runtime.rowPartition.value.pinnedBottomRows.length,
    )
  })
  const pinnedTopRows = computed(() => options.runtime.rowPartition.value.pinnedTopRows)
  const effectiveIndexColumnWidth = computed(() => showRowIndex.value
    ? resolveDataGridIndexColumnWidth(options.indexColumnStyle?.value, totalSelectableRows.value)
    : 0)
  const columnService = useDataGridTableStageColumns<TRow>({
    runtime: options.runtime,
    visibleColumns: options.visibleColumns,
    showRowSelection: options.showRowSelection,
    rowSelectionColumnWidth: options.rowSelectionColumnWidth,
    isCellEditable: options.isCellEditable,
  })
  const {
    orderedVisibleColumns,
    centerColumns,
    resolveColumnWidth,
    isRowSelectionColumnKey,
    isRowSelectionColumn,
    isCellEditable,
    isCellEditableByKey,
    rowSelectionColumn,
  } = columnService

  const rowHeightRevision = ref(0)
  const rowHeightMetrics = createDataGridAppRowHeightMetrics({
    totalRows: () => totalSelectableRows.value,
    resolveBaseRowHeight: () => options.normalizedBaseRowHeight.value,
    resolveRowHeightOverride: rowIndex => options.runtime.api.view.getRowHeightOverride(rowIndex),
    resolveRowHeightVersion: () => {
      // Height overrides live outside Vue; every geometry consumer must track edits
      // even when the rendered row range and spacer sizes stay unchanged.
      void rowHeightRevision.value
      return options.runtime.api.view.getRowHeightVersion()
    },
    hasRowHeightOverrides: () => options.runtime.api.view.getRowHeightVersion() > 0,
    resolveRowHeightOverridesSnapshot: () => options.runtime.api.view.getRowHeightOverridesSnapshot?.() ?? null,
    resolveLastRowHeightMutation: () => options.runtime.api.view.getLastRowHeightMutation?.() ?? null,
  })
  const resolveHeightForRowSpan = (rowCount: number): number => {
    const normalizedRowCount = Math.max(0, Math.trunc(rowCount))
    if (normalizedRowCount <= 0) {
      return 0
    }
    const totalResolvedHeight = rowHeightMetrics.resolveTotalHeight()
    if (normalizedRowCount <= totalBodyRows.value) {
      return rowHeightMetrics.resolveRowOffset(normalizedRowCount)
    }
    return totalResolvedHeight + ((normalizedRowCount - totalBodyRows.value) * options.normalizedBaseRowHeight.value)
  }
  const autoHeightBodyHeight = computed<number | null>(() => {
    if (options.layoutMode.value !== "auto-height") {
      return null
    }
    let resolvedHeight = rowHeightMetrics.resolveTotalHeight()
    if (options.minRows.value !== null) {
      resolvedHeight = Math.max(resolvedHeight, resolveHeightForRowSpan(options.minRows.value))
    }
    if (options.maxRows.value !== null) {
      resolvedHeight = Math.min(resolvedHeight, resolveHeightForRowSpan(options.maxRows.value))
    }
    return Math.max(0, Math.trunc(resolvedHeight))
  })
  const stageStyle = computed<CSSProperties>(() => {
    const baseStyle = {
      "--datagrid-base-row-height": `${Math.max(1, Math.trunc(options.normalizedBaseRowHeight.value))}px`,
    } as CSSProperties
    if (options.layoutMode.value !== "auto-height") {
      return baseStyle
    }
    return {
      ...baseStyle,
      height: "auto",
    }
  })
  const bodyShellStyle = computed<CSSProperties>(() => {
    if (options.layoutMode.value !== "auto-height") {
      return {}
    }
    const resolvedHeight = autoHeightBodyHeight.value ?? 0
    return {
      height: `${resolvedHeight}px`,
      maxHeight: `${resolvedHeight}px`,
    }
  })

  let isEditingCellForSelection: (
    row: import("@affino/datagrid-vue/headless").DataGridRowNode<TRow>,
    columnKey: string,
  ) => boolean = () => false

  const {
    headerViewportRef,
    bodyViewportRef,
    displayRows,
    displayRowsRevision,
    renderedViewportRange,
    pinnedBottomRows,
    renderedColumns,
    viewportRowStart,
    viewportRowEnd,
    viewportColumnStart,
    topSpacerHeight,
    bottomSpacerHeight,
    leftColumnSpacerWidth,
    rightColumnSpacerWidth,
    gridContentStyle,
    mainTrackStyle,
    indexColumnStyle,
    columnStyle: _viewportColumnStyle,
    handleViewportScroll,
    syncRenderedRowsInRange,
    syncViewportFromDom,
    scheduleViewportSync,
    cancelScheduledViewportSync,
  } = useDataGridAppViewport<TRow>({
    runtime: placeholderRows.visualRuntime,
    mode: options.mode,
    rowRenderMode: options.rowRenderMode,
    rowVirtualizationEnabled: computed(() => options.virtualization.value.rows),
    columnVirtualizationEnabled: computed(() => options.virtualization.value.columns),
    totalRows: totalSelectableRows,
    visibleColumns: centerColumns,
    sizingColumns: orderedVisibleColumns,
    normalizedBaseRowHeight: options.normalizedBaseRowHeight,
    resolveColumnWidth,
    defaultColumnWidth: DEFAULT_COLUMN_WIDTH,
    indexColumnWidth: 0,
    flexFillOffsetWidth: effectiveIndexColumnWidth.value,
    rowOverscan: computed(() => options.virtualization.value.rowOverscan),
    columnOverscan: computed(() => options.virtualization.value.columnOverscan),
    measureVisibleRowHeights: () => measureVisibleRowHeights(),
    resolveRowHeight: rowHeightMetrics.resolveRowHeight,
    resolveRowOffset: rowHeightMetrics.resolveRowOffset,
    resolveRowIndexAtOffset: rowHeightMetrics.resolveRowIndexAtOffset,
    resolveTotalRowHeight: rowHeightMetrics.resolveTotalHeight,
    headerScrollSyncMode: "external",
  })

  const runtimeRowModelRevision = computed(() => {
    void options.rowVersion.value
    void options.runtime.rowPartition.value
    return options.runtimeRowModel?.getSnapshot?.().revision ?? options.runtime.api.rows.getSnapshot().revision ?? null
  })
  const runtimeProjectionRevision = computed(() => {
    void runtimeRowModelRevision.value
    return options.runtimeRowModel?.getSnapshot?.().projection?.version
      ?? options.runtime.api.rows.getSnapshot().projection?.version
      ?? runtimeRowModelRevision.value
  })

  const handleCenterPaneDiagnostics = (payload: DataGridTableStageCenterPaneDiagnostics): void => {
    if ("renderedViewport" in payload && payload.renderedViewport) {
      latestRenderedBodyViewport.value = {
        startRow: Math.max(0, Math.trunc(payload.renderedViewport.start)),
        endRow: Math.max(Math.max(0, Math.trunc(payload.renderedViewport.start)), Math.trunc(payload.renderedViewport.end)),
      }
      options.reportFillPlumbingDetail?.("centerPaneStoredRenderedViewport", formatRenderedBodyViewport(latestRenderedBodyViewport.value))
    }
    if (typeof payload.debugJson === "string" && payload.debugJson.length > 0) {
      try {
        const parsed = JSON.parse(payload.debugJson) as {
          renderedViewport?: { start?: number | null; end?: number | null } | null
        }
        const start = parsed.renderedViewport?.start
        const end = parsed.renderedViewport?.end
        if (latestRenderedBodyViewport.value == null && Number.isFinite(start) && Number.isFinite(end)) {
          latestRenderedBodyViewport.value = {
            startRow: Math.max(0, Math.trunc(start as number)),
            endRow: Math.max(Math.max(0, Math.trunc(start as number)), Math.trunc(end as number)),
          }
          options.reportFillPlumbingDetail?.("centerPaneStoredRenderedViewport", formatRenderedBodyViewport(latestRenderedBodyViewport.value))
        }
      } catch {
        // Ignore malformed diagnostics payloads.
      }
    }
    options.reportCenterPaneDiagnostics?.(payload)
  }
  const resolveStageColumnStyle = (columnKey: string): Record<string, string> => {
    return _viewportColumnStyle(columnKey)
  }

  const selectableRuntime = placeholderRows.visualRuntime
  const resolveSelectableRowIndexById = selectableRuntime.resolveBodyRowIndexById
  const resolveSelectableRowAtIndex = (rowIndex: number): DataGridTableRow<TRow> | null => {
    if (!Number.isFinite(rowIndex)) {
      return null
    }
    const normalizedIndex = Math.max(0, Math.trunc(rowIndex))
    const pinnedTopCount = options.runtime.rowPartition.value.pinnedTopRows.length
    if (normalizedIndex < pinnedTopCount) {
      return options.runtime.rowPartition.value.pinnedTopRows[normalizedIndex] ?? null
    }
    const bodyIndex = normalizedIndex - pinnedTopCount
    if (bodyIndex < totalSelectableRows.value) {
      return selectableRuntime.getBodyRowAtIndex(bodyIndex)
    }
    const pinnedBottomIndex = bodyIndex - totalSelectableRows.value
    return options.runtime.rowPartition.value.pinnedBottomRows[pinnedBottomIndex] ?? null
  }

  const resolveSelectionProjectionIndexByRowId = (rowId: string | number): number | null => {
    const partition = options.runtime.rowPartition.value
    const pinnedTopIndex = partition.pinnedTopRows.findIndex(row => row.rowId === rowId)
    if (pinnedTopIndex >= 0) {
      return pinnedTopIndex
    }
    const bodyIndex = resolveSelectableRowIndexById(rowId)
    if (bodyIndex >= 0) {
      return partition.pinnedTopRows.length + bodyIndex
    }
    const pinnedBottomIndex = partition.pinnedBottomRows.findIndex(row => row.rowId === rowId)
    return pinnedBottomIndex >= 0
      ? partition.pinnedTopRows.length + partition.bodyRowCount + pinnedBottomIndex
      : null
  }
  const resolveRowSelectionProjectionRevision = (): number => {
    const snapshot = options.runtimeRowModel?.getSnapshot?.() ?? options.runtime.api.rows.getSnapshot()
    const revision = snapshot.projection?.version ?? snapshot.revision ?? 0
    return Number.isFinite(revision) ? Math.trunc(revision) : 0
  }

  function resolveLoadedRowIntervals(range: DataGridCopyRange): readonly { start: number; end: number }[] {
    const rowModel = (options.runtimeRowModel ?? options.runtime.rowModel) as DataGridLoadedRowIntervalProvider | null | undefined
    return rowModel?.getLoadedRowIntervals?.({
      start: range.startRow,
      end: range.endRow,
    }) ?? []
  }

  const {
    rowStyle,
    isRowAutosizeProbe,
    measureVisibleRowHeights,
    startRowResize,
    autosizeRow,
    consumeRecentRowResizeInteraction,
    dispose: disposeRowSizing,
  } = useDataGridAppRowSizing<TRow>({
    mode: options.mode,
    rowHeightMode: options.rowHeightMode,
    normalizedBaseRowHeight: options.normalizedBaseRowHeight,
    viewportRowStart,
    bodyViewportRef,
    runtime: options.runtime as never,
    minRowHeight: MIN_ROW_HEIGHT,
    syncViewport: () => {
      rowHeightRevision.value += 1
      syncViewportFromDom()
    },
  })

  const selectionController = useDataGridAppCellSelection<TRow>({
    mode: options.mode,
    enableCellSelection: options.enableCellSelection,
    runtime: {
      api: selectableRuntime.api,
      getBodyRowAtIndex: resolveSelectableRowAtIndex,
    } as never,
    totalRows: totalInteractiveRows,
    visibleColumns: orderedVisibleColumns,
    viewportRowStart,
    resolveRowIndex: (rowOffset: number) => {
      const row = displayRows.value[rowOffset]
      return row && Number.isFinite(row.displayIndex)
        ? Math.max(0, Math.trunc(row.displayIndex))
        : viewportRowStart.value + rowOffset
    },
    selectionSnapshot: options.selectionSnapshot,
    selectionAnchor: options.selectionAnchor as never,
    isEditingCell: (row, columnKey): boolean => isEditingCellForSelection(row, columnKey),
    isVirtualSelectionMode: () => {
      const snapshot = options.runtimeRowModel?.getSnapshot?.() ?? selectableRuntime.api.rows.getSnapshot()
      const sparseDiagnostics = options.runtime.rowModel?.getSparseRowModelDiagnostics?.()
      return snapshot.kind === "server" || sparseDiagnostics != null
    },
    isRowLoadedAtIndex: rowIndex => {
      const row = selectableRuntime.getBodyRowAtIndex(rowIndex)
      return !!row && !placeholderRows.isPlaceholderRow(row)
    },
    resolveLoadedRowIntervals,
    resolveProjectionIdentity: () => {
      const snapshot = options.runtimeRowModel?.getSnapshot?.() ?? selectableRuntime.api.rows.getSnapshot()
      return buildDataGridSelectionProjectionIdentity(snapshot)
    },
  })

  const {
    normalizeRowId,
    normalizeCellCoord,
    resolveSelectionRange: resolveSelectionRangeForClipboard,
    resolveSelectionRanges,
    resolveCurrentCellCoord: resolveCurrentCellCoordForClipboard,
    applySelectionRange: applyClipboardSelectionRange,
    applyCellSelectionByCoord,
    setCellSelection,
    clearCellSelection,
    isCellSelected: isCommittedCellSelected,
  } = selectionController
  const isCommittedSelectionAnchorCell = selectionController.isSelectionAnchorCell ?? (() => false)
  const shouldHighlightCommittedSelectedCell = selectionController.shouldHighlightSelectedCell
    ?? ((rowOffset: number, columnIndex: number) => isCommittedCellSelected(rowOffset, columnIndex))
  const isCommittedCellOnSelectionEdge = selectionController.isCellOnSelectionEdge
    ?? (() => false)

  const cloneHistorySelectionSnapshot = (
    snapshot: DataGridSelectionSnapshot | null,
  ): DataGridSelectionSnapshot | null => {
    if (!snapshot) {
      return null
    }
    return JSON.parse(JSON.stringify(snapshot)) as DataGridSelectionSnapshot
  }

  const normalizeHistoryRestorationRowId = (value: unknown): string | number | null => (
    typeof value === "string" || typeof value === "number" ? value : null
  )

  const captureHistoryRestorationState = (): DataGridAppHistoryRestorationState | null => {
    const snapshot = cloneHistorySelectionSnapshot(options.selectionSnapshot.value)
    const activeCell = snapshot?.activeCell
    const activeCellRowId = normalizeHistoryRestorationRowId(activeCell?.rowId)
    if (!snapshot && !activeCell) {
      return null
    }
    return {
      ...(activeCell
        ? {
            activeCell: {
              rowIndex: activeCell.rowIndex,
              columnIndex: activeCell.colIndex,
              rowId: activeCellRowId,
              columnKey: orderedVisibleColumns.value[activeCell.colIndex]?.key ?? null,
            },
            focusTarget: {
              rowIndex: activeCell.rowIndex,
              columnIndex: activeCell.colIndex,
              rowId: activeCellRowId,
              columnKey: orderedVisibleColumns.value[activeCell.colIndex]?.key ?? null,
            },
            scrollAnchor: {
              rowIndex: activeCell.rowIndex,
              columnIndex: activeCell.colIndex,
              rowId: activeCellRowId,
              columnKey: orderedVisibleColumns.value[activeCell.colIndex]?.key ?? null,
            },
          }
        : {}),
      ...(snapshot ? { selectionSnapshot: snapshot } : {}),
    }
  }

  const applyHistoryRestorationState = async (
    state: DataGridAppHistoryRestorationState,
  ): Promise<void> => {
    const selectionSnapshot = state.selectionSnapshot as DataGridSelectionSnapshot | null | undefined
    if (selectionSnapshot) {
      const clonedSnapshot = cloneHistorySelectionSnapshot(selectionSnapshot)
      if (clonedSnapshot) {
        options.selectionSnapshot.value = clonedSnapshot
        if (selectableRuntime.api.selection.hasSupport()) {
          selectableRuntime.api.selection.setSnapshot(clonedSnapshot)
        }
      }
    }
    const focusTarget = state.focusTarget ?? state.activeCell ?? state.scrollAnchor ?? null
    if (focusTarget) {
      await nextTick()
      ensureKeyboardActiveCellVisible(focusTarget.rowIndex, focusTarget.columnIndex)
    }
  }

  const refreshVirtualSelectionCoverage = (): void => {
    const snapshot = options.selectionSnapshot.value
    if (!snapshot?.ranges.some(range => range.virtual)) {
      return
    }
    const projectionIdentity = buildDataGridSelectionProjectionIdentity(
      options.runtimeRowModel?.getSnapshot?.() ?? selectableRuntime.api.rows.getSnapshot(),
    )
    let changed = false
    const nextRanges = snapshot.ranges.map(range => {
      if (!range.virtual) {
        return range
      }
      const coverage = collectDataGridSelectionLoadedCoverage(range, {
        maxScanRows: DATA_GRID_VIRTUAL_SELECTION_MAX_SCAN_ROWS,
        loadedIntervals: resolveLoadedRowIntervals({
          startRow: range.startRow,
          endRow: range.endRow,
          startColumn: range.startCol,
          endColumn: range.endCol,
        }),
        isRowLoaded: rowIndex => {
          const row = selectableRuntime.getBodyRowAtIndex(rowIndex)
          return !!row && !placeholderRows.isPlaceholderRow(row)
        },
        getRowIdAtIndex: rowIndex => selectableRuntime.getBodyRowAtIndex(rowIndex)?.rowId ?? null,
      })
      const nextProjectionIdentity = range.virtual.projectionIdentity ?? projectionIdentity
      const projectionStale =
        range.virtual.projectionStale === true
        || (
          range.virtual.projectionIdentity != null
          && projectionIdentity != null
          && !isSameDataGridSelectionProjectionIdentity(range.virtual.projectionIdentity, projectionIdentity)
        )
      const nextVirtual = createDataGridVirtualSelectionMetadata({
        range,
        anchorCell: range.anchor,
        focusCell: range.focus,
        coverage,
        projectionIdentity: nextProjectionIdentity,
        projectionStale,
        staleReason: projectionStale
          ? range.virtual.staleReason ?? "Selection projection changed after refresh."
          : range.virtual.staleReason ?? null,
      })
      if (!changed && !isSameDataGridVirtualSelectionMetadata(range.virtual, nextVirtual)) {
        changed = true
      }
      return {
        ...range,
        virtual: nextVirtual,
      }
    })
    if (!changed) {
      return
    }
    const nextSnapshot = {
      ...snapshot,
      ranges: nextRanges,
    }
    options.selectionSnapshot.value = nextSnapshot
    if (selectableRuntime.api.selection.hasSupport()) {
      selectableRuntime.api.selection.setSnapshot(nextSnapshot)
    }
  }
  watch(displayRowsRevision, () => {
    refreshVirtualSelectionCoverage()
  })

  function isSameDataGridSelectionProjectionIdentity(
    left: ReturnType<typeof buildDataGridSelectionProjectionIdentity>,
    right: ReturnType<typeof buildDataGridSelectionProjectionIdentity>,
  ): boolean {
    return left?.rowModelKind === right?.rowModelKind
      && left?.revision === right?.revision
      && left?.datasetVersion === right?.datasetVersion
      && left?.projectionKey === right?.projectionKey
  }

  function isSameDataGridSelectionLoadedCoverage(
    left: NonNullable<NonNullable<NonNullable<DataGridSelectionSnapshot["ranges"][number]["virtual"]>>["coverage"]>,
    right: NonNullable<NonNullable<NonNullable<DataGridSelectionSnapshot["ranges"][number]["virtual"]>>["coverage"]>,
  ): boolean {
    return left.isFullyLoaded === right.isFullyLoaded
      && left.loadedRowCount === right.loadedRowCount
      && left.totalRowCount === right.totalRowCount
      && left.scanLimited === right.scanLimited
      && sameDataGridSelectionIntervals(left.missingIntervals, right.missingIntervals)
      && sameDataGridSelectionRowIds(left.rowIds, right.rowIds)
  }

  function isSameDataGridVirtualSelectionMetadata(
    left: NonNullable<DataGridSelectionSnapshot["ranges"][number]["virtual"]>,
    right: NonNullable<DataGridSelectionSnapshot["ranges"][number]["virtual"]>,
  ): boolean {
    return left.startRowIndex === right.startRowIndex
      && left.endRowIndex === right.endRowIndex
      && left.startColumnIndex === right.startColumnIndex
      && left.endColumnIndex === right.endColumnIndex
      && left.isVirtualSelection === right.isVirtualSelection
      && left.projectionStale === right.projectionStale
      && left.staleReason === right.staleReason
      && left.datasetVersion === right.datasetVersion
      && left.anchorCell.rowIndex === right.anchorCell.rowIndex
      && left.anchorCell.colIndex === right.anchorCell.colIndex
      && left.anchorCell.rowId === right.anchorCell.rowId
      && left.focusCell.rowIndex === right.focusCell.rowIndex
      && left.focusCell.colIndex === right.focusCell.colIndex
      && left.focusCell.rowId === right.focusCell.rowId
      && isSameDataGridSelectionProjectionIdentity(left.projectionIdentity ?? null, right.projectionIdentity ?? null)
      && isSameDataGridSelectionLoadedCoverage(left.coverage, right.coverage)
  }

  function sameDataGridSelectionIntervals(
    left: readonly { startRow: number; endRow: number }[],
    right: readonly { startRow: number; endRow: number }[],
  ): boolean {
    if (left.length !== right.length) {
      return false
    }
    for (let index = 0; index < left.length; index += 1) {
      const leftInterval = left[index]
      const rightInterval = right[index]
      if (!leftInterval || !rightInterval) {
        return false
      }
      if (leftInterval.startRow !== rightInterval.startRow || leftInterval.endRow !== rightInterval.endRow) {
        return false
      }
    }
    return true
  }

  function sameDataGridSelectionRowIds(
    left: readonly { rowIndex: number; rowId: unknown }[],
    right: readonly { rowIndex: number; rowId: unknown }[],
  ): boolean {
    if (left.length !== right.length) {
      return false
    }
    for (let index = 0; index < left.length; index += 1) {
      const leftRow = left[index]
      const rightRow = right[index]
      if (!leftRow || !rightRow) {
        return false
      }
      if (leftRow.rowIndex !== rightRow.rowIndex || leftRow.rowId !== rightRow.rowId) {
        return false
      }
    }
    return true
  }

  const selectionAnchorCell = computed(() => {
    const snapshot = options.selectionSnapshot.value
    if (!snapshot || snapshot.ranges.length === 0) {
      return null
    }
    const activeIndex = snapshot.activeRangeIndex ?? 0
    const anchor = snapshot.ranges[activeIndex]?.anchor ?? snapshot.ranges[0]?.anchor ?? null
    if (
      !anchor
      || typeof anchor.rowIndex !== "number"
      || typeof anchor.colIndex !== "number"
      || !Number.isFinite(anchor.rowIndex)
      || !Number.isFinite(anchor.colIndex)
    ) {
      return null
    }
    return {
      rowIndex: Math.trunc(anchor.rowIndex),
      columnIndex: Math.trunc(anchor.colIndex),
    }
  })

  let acquireRowSelectionInteractionOwner: (owner: "row-selection") => (() => void) | null = () => null

  const rowSelectionService = useDataGridTableStageRowSelection<TRow>({
    runtime: options.runtime,
    isPlaceholderRow: placeholderRows.isPlaceholderRow,
    rowSelectionColumn,
    orderedVisibleColumns,
    displayRows,
    sourceRows: options.sourceRows ?? options.rows,
    resolveSourceRowId: options.resolveSourceRowId,
    rowSelectionSnapshot: rowSelectionSnapshotRef,
    cellSelectionSnapshot: options.selectionSnapshot,
    enableCellSelection: options.enableCellSelection,
    applyRowSelectionMutation: mutator => {
      if (!options.runtime.api.rowSelection.hasSupport()) {
        return
      }
      mutator(options.runtime.api.rowSelection)
      syncRowSelectionSnapshotFromRuntime()
      flushRowSelectionSnapshotUpdates()
    },
    viewportRowStart,
    selectionAnchorCell,
    resolveSelectionRange: resolveSelectionRangeForClipboard,
    applySelectionRange: applyClipboardSelectionRange,
    rowHeaderAction: options.rowHeaderAction,
    isRowSelectable: options.isRowSelectable as ((row: DataGridTableRow<TRow>) => boolean) | undefined,
    resolveProjectionIndexByRowId: resolveSelectionProjectionIndexByRowId,
    resolveProjectionRowAtIndex: resolveSelectableRowAtIndex,
    getProjectionRevision: resolveRowSelectionProjectionRevision,
    acquireInteractionOwner: owner => acquireRowSelectionInteractionOwner(owner),
  })
  const {
    readRowSelectionCell,
    readRowSelectionDisplayCell,
    toggleRowCheckboxSelected,
  } = rowSelectionService

  const stageIndexColumnStyle = computed(() => {
    const width = `${effectiveIndexColumnWidth.value}px`
    return {
      ...indexColumnStyle.value,
      ...options.indexColumnStyle?.value,
      width,
      minWidth: width,
      maxWidth: width,
    }
  })

  const historyService = useDataGridTableStageHistory<TRow>({
    runtime: options.runtime,
    cloneRowData: options.cloneRowData,
    syncViewport: () => syncViewportFromDom(),
    enabled: options.historyEnabled?.value !== false,
    maxHistoryDepth: options.historyMaxDepth?.value,
    captureRestorationState: captureHistoryRestorationState,
    applyRestorationState: applyHistoryRestorationState,
    history: options.history,
  })
  const {
    captureHistorySnapshot,
    captureHistorySnapshotForRowIds,
    recordHistoryIntentTransaction,
    canUndoHistory,
    canRedoHistory,
    runHistoryAction: runIntentHistoryAction,
  } = historyService
  const lastServerFillOperation = ref<DataGridAppFillOperationRecord | null>(null)
  const lastServerFillState = ref<DataGridAppServerFillState>(null)
  const lastServerFillCustomOverlays = computed<readonly DataGridTableStageCustomOverlay[]>(() => {
    const operation = lastServerFillOperation.value
    if (!operation?.affectedRange) {
      return []
    }
    return [{
      key: "server-fill-affected-range",
      ranges: [operation.affectedRange],
      className: "grid-selection-overlay--server-fill",
      segmentClassName: "grid-selection-overlay__segment--server-fill",
      borderColor: "color-mix(in srgb, var(--datagrid-accent-strong) 72%, var(--datagrid-text-color) 28%)",
      backgroundColor: "color-mix(in srgb, var(--datagrid-accent-strong) 10%, transparent)",
      borderStyle: "solid",
      hideSingleCell: false,
      zIndex: 7,
    }]
  })

  const {
    rowIndexLabel,
    readCell,
    readDisplayCell,
    rowClass,
    toggleGroupRow,
  } = useDataGridAppRowPresentation<TRow>({
    mode: options.mode,
    runtime: options.runtime as never,
    viewportRowStart,
    firstColumnKey: options.firstColumnKey,
  })
  const toggleGroupRowWithNotification = (row: DataGridRowNode<TRow>): void => {
    const wasExpanded = row.kind === "group" && row.state.expanded
    toggleGroupRow(row)
    options.onGroupToggle?.(row, wasExpanded)
  }

  const cellIoService = useDataGridTableStageCellIo<TRow>({
    runtime: options.runtime,
    viewportRowStart,
    ensureEditableRowAtIndex: rowIndex => placeholderRows.ensureMaterializedRowAt(rowIndex, "toggle"),
    isRowSelectionColumnKey,
    isRowSelectionColumn,
    isCellEditableByKey,
    readRowSelectionCell,
    readRowSelectionDisplayCell,
    readCell,
    readDisplayCell,
    toggleRowCheckboxSelected,
    captureHistorySnapshot,
    captureHistorySnapshotForRowIds,
    recordHistoryIntentTransaction,
    syncViewport: () => syncViewportFromDom(),
  })
  const {
    readStageCell,
  } = cellIoService

  const isResolvedSurfaceCellEditable = (
    row: DataGridTableRow<TRow>,
    column: DataGridColumnSnapshot | null | undefined,
    fallback: () => boolean,
  ): boolean => {
    if (placeholderRows.isPlaceholderRow(row)) {
      return placeholderRows.isPlaceholderCellEditable(column)
    }
    return fallback()
  }

  const isSurfaceCellEditableByKey = (
    row: DataGridTableRow<TRow>,
    rowIndex: number,
    columnKey: string,
    columnIndex: number,
  ): boolean => {
    return isResolvedSurfaceCellEditable(
      row,
      orderedVisibleColumns.value[columnIndex],
      () => isCellEditableByKey(row, rowIndex, columnKey, columnIndex),
    )
  }

  const resolveServerOperationDataSource = (): {
    executeOperation?: (request: Record<string, unknown>) => Promise<Record<string, unknown>> | Record<string, unknown>
  } | null => {
    const snapshot = options.runtimeRowModel?.getSnapshot?.()
    if (snapshot?.kind !== "server") {
      return null
    }
    const dataSource = (options.runtimeRowModel as unknown as {
      dataSource?: {
        executeOperation?: (request: Record<string, unknown>) => Promise<Record<string, unknown>> | Record<string, unknown>
      }
    } | null)?.dataSource
    return typeof dataSource?.executeOperation === "function" ? dataSource : null
  }

  const buildServerOperationProjection = () => {
    const snapshot = options.runtimeRowModel?.getSnapshot?.() ?? options.runtime.api.rows.getSnapshot()
    return {
      sortModel: snapshot.sortModel ?? [],
      filterModel: snapshot.filterModel ?? null,
      groupBy: snapshot.groupBy ?? null,
      groupExpansion: snapshot.groupExpansion ?? { expandedByDefault: false, toggledGroupKeys: [] },
      treeData: null,
      pivot: null,
      pagination: snapshot.pagination ?? {
        enabled: false,
        pageSize: 0,
        currentPage: 0,
        pageCount: 0,
        totalRowCount: 0,
        startIndex: 0,
        endIndex: 0,
      },
    }
  }

  const applyServerOperationInvalidation = (result: Record<string, unknown>): void => {
    const invalidation = result.invalidation as
      | { kind?: unknown; range?: { start?: unknown; end?: unknown }; rowIds?: readonly (string | number)[] }
      | null
      | undefined
    if (!invalidation || typeof invalidation !== "object") {
      return
    }
    const runtimeRowModel = options.runtimeRowModel as unknown as {
      invalidateAll?: () => void
      invalidateRange?: (range: { start: number; end: number }) => void
      invalidateRows?: (rowIds: readonly (string | number)[]) => void
    } | null
    if (invalidation.kind === "rows" && Array.isArray(invalidation.rowIds) && typeof runtimeRowModel?.invalidateRows === "function") {
      runtimeRowModel.invalidateRows(invalidation.rowIds)
      return
    }
    if (invalidation.kind === "range" && typeof runtimeRowModel?.invalidateRange === "function") {
      const start = Number(invalidation.range?.start)
      const end = Number(invalidation.range?.end)
      if (Number.isFinite(start) && Number.isFinite(end)) {
        runtimeRowModel.invalidateRange({ start, end })
      }
      return
    }
    if (invalidation.kind === "all" && typeof runtimeRowModel?.invalidateAll === "function") {
      runtimeRowModel.invalidateAll()
    }
  }

  const normalizeServerOperationClipboardResult = (
    result: Record<string, unknown> | null | undefined,
    fallbackMessage: string,
  ): { ok: boolean; message: string; payload?: string | null } => {
    if (!result) {
      return { ok: false, message: "Server operation failed." }
    }
    const status = typeof result.status === "string" ? result.status : "rejected"
    const ok = status === "committed" || status === "partial"
    const payload = result.payload && typeof result.payload === "object"
      ? (result.payload as { text?: unknown }).text
      : null
    const warnings = Array.isArray(result.warnings) ? result.warnings.filter((warning): warning is string => typeof warning === "string") : []
    return {
      ok,
      message: warnings[0] ?? (ok ? fallbackMessage : "Server operation rejected."),
      ...(typeof payload === "string" ? { payload } : {}),
    }
  }

  const createServerClipboardOperations = (): DataGridAppServerClipboardOperations | undefined => {
    const dataSource = resolveServerOperationDataSource()
    if (!dataSource?.executeOperation) {
      return undefined
    }
    const execute = async (
      kind: "copy" | "cut" | "paste",
      request: Record<string, unknown>,
      fallbackMessage: string,
    ) => {
      const snapshot = options.runtimeRowModel?.getSnapshot?.()
      const result = await dataSource.executeOperation?.({
        ...request,
        kind,
        operationId: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        baseRevision: snapshot?.revision ?? null,
        projection: buildServerOperationProjection(),
      })
      applyServerOperationInvalidation(result ?? {})
      return normalizeServerOperationClipboardResult(result, fallbackMessage)
    }
    return {
      capabilities: {
        copy: true,
        cut: true,
        paste: true,
        clear: true,
        delete: true,
        fill: true,
        rangeMove: true,
      },
      copy: request => execute("copy", {
        selection: {
          ranges: request.ranges,
          activeRangeIndex: 0,
        },
        sourceRange: request.range,
        sourceRanges: request.ranges,
        columns: request.columns,
        payload: { format: "tsv" },
        metadata: { trigger: request.trigger },
      }, "Server copied selected range"),
      cut: request => execute("cut", {
        selection: {
          ranges: request.ranges,
          activeRangeIndex: 0,
        },
        sourceRange: request.range,
        sourceRanges: request.ranges,
        columns: request.columns,
        payload: { format: "tsv" },
        metadata: { trigger: request.trigger },
      }, "Server staged selected range for cut"),
      paste: request => execute("paste", {
        targetRange: request.targetRanges[0] ?? null,
        targetRanges: request.targetRanges,
        sourceRange: request.sourceRange,
        columns: request.columns,
        payload: {
          format: "tsv",
          cells: request.matrix,
        },
        mode: request.mode,
        expectedCounts: {
          rows: request.targetRanges.reduce((total, range) => total + Math.max(0, range.endRow - range.startRow + 1), 0),
          cells: request.targetRanges.reduce((total, range) => (
            total + Math.max(0, range.endRow - range.startRow + 1) * Math.max(0, range.endColumn - range.startColumn + 1)
          ), 0),
        },
        metadata: {
          trigger: request.trigger,
          pendingOperation: request.pendingOperation,
        },
      }, "Server pasted selected range"),
    }
  }

  const clipboardOptions: UseDataGridAppClipboardOptions<TRow, unknown> & {
    onPasteResult?: (result: DataGridClipboardPasteResult) => void
  } = {
    mode: options.mode,
    runtime: selectableRuntime as never,
    totalRows: totalSelectableRows,
    visibleColumns: orderedVisibleColumns,
    viewportRowStart,
    resolveSelectionRange: resolveSelectionRangeForClipboard,
    resolveSelectionRanges,
    resolveSelectionSnapshot: () => options.selectionSnapshot.value,
    resolveCurrentCellCoord: resolveCurrentCellCoordForClipboard,
    applySelectionRange: applyClipboardSelectionRange,
    clearCellSelection,
    captureRowsSnapshot: captureHistorySnapshot,
    captureRowsSnapshotForRowIds: captureHistorySnapshotForRowIds,
    recordEditTransaction: (beforeSnapshot, afterSnapshotOverride, label) => {
      recordHistoryIntentTransaction({
        intent: "edit",
        label: label ?? "Cell edit",
      }, beforeSnapshot, afterSnapshotOverride)
    },
    readCell: (row, columnKey) => readStageCell(row, columnKey),
    readClipboardCell: options.readClipboardCell
      ? (row, columnKey) => options.readClipboardCell?.(row, columnKey) ?? ""
      : undefined,
    setLastAction: message => {
      options.reportFillWarning?.(message)
    },
    isCellEditable: isSurfaceCellEditableByKey,
    syncViewport: () => syncViewportFromDom(),
    applyClipboardEdits: options.applyClipboardEdits,
    serverClipboardOperations: createServerClipboardOperations(),
    onPasteResult: options.reportClipboardPasteResult,
    buildFillMatrixFromRange: options.buildFillMatrixFromRange,
    buildPasteSpecialMatrixFromRange: options.buildPasteSpecialMatrixFromRange,
    ensureEditableRowAtIndex: rowIndex => placeholderRows.ensureMaterializedRowAt(rowIndex, "paste"),
  }
  const clipboard = useDataGridAppClipboard<TRow, unknown>(clipboardOptions)

  const {
    normalizeClipboardRange,
    applyClipboardEdits,
    rangesEqual,
    buildFillMatrixFromRange,
    clearPendingClipboardOperation,
    copySelectedCells,
    pasteSelectedCells,
    cutSelectedCells,
    isCellInPendingClipboardRange,
    isCellOnPendingClipboardEdge,
  } = clipboard

  const {
    ensureKeyboardActiveCellVisible,
    revealCellInComfortZone,
  } = useDataGridAppActiveCellViewport({
    bodyViewportRef,
    visibleColumns: orderedVisibleColumns,
    resolveColumnWidth,
    normalizedBaseRowHeight: options.normalizedBaseRowHeight,
    resolveRowHeight: rowHeightMetrics.resolveRowHeight,
    resolveRowOffset: rowHeightMetrics.resolveRowOffset,
    indexColumnWidth: effectiveIndexColumnWidth.value,
    defaultColumnWidth: DEFAULT_COLUMN_WIDTH,
    syncViewport: () => syncViewportFromDom(),
  })

  const {
    editingCell,
    editingCellValue,
    editingCellInitialFilter,
    editingCellOpenOnMount,
    editingCellValidationMessage,
    editingCellPending,
    editingCellRejectedReason,
    isEditingCell,
    startInlineEdit,
    updateEditingCellValue,
    appendInlineEditTextInput,
    commitInlineEdit,
    cancelInlineEdit,
    handleEditorKeydown,
    handleEditorBlur,
  } = useDataGridAppInlineEditing<TRow, unknown>({
    mode: options.mode,
    bodyViewportRef,
    visibleColumns: orderedVisibleColumns,
    totalRows: totalSelectableRows,
    runtime: selectableRuntime as never,
    readCell: (row, columnKey) => readStageCell(row, columnKey),
    resolveRowIndexById: resolveSelectableRowIndexById,
    applyCellSelection: coord => {
      applyCellSelectionByCoord(coord, false)
    },
    ensureActiveCellVisible: (rowIndex, columnIndex) => {
      ensureKeyboardActiveCellVisible(rowIndex, columnIndex)
    },
    isCellEditable: isSurfaceCellEditableByKey,
    captureRowsSnapshot: captureHistorySnapshot,
    captureRowsSnapshotForRowIds: captureHistorySnapshotForRowIds,
    recordEditTransaction: (beforeSnapshot, afterSnapshotOverride, label) => {
      recordHistoryIntentTransaction({
        intent: "edit",
        label: label ?? "Cell edit",
      }, beforeSnapshot, afterSnapshotOverride)
    },
    setLastAction: message => {
      options.reportFillWarning?.(message)
    },
    ensureEditableRowAtIndex: rowIndex => placeholderRows.ensureMaterializedRowAt(rowIndex, "edit"),
    onCellEdit: options.onCellEdit,
  })

  const isRenderedEditingColumn = (columnKey: string): boolean => {
    if (renderedColumns.value.some(column => column.key === columnKey)) {
      return true
    }
    return orderedVisibleColumns.value.some(column => (
      column.key === columnKey
      && (column.pin === "left" || column.pin === "right")
    ))
  }

  const isRenderedEditingRow = (rowId: string | number): boolean => {
    return pinnedTopRows.value.some(row => row.rowId === rowId)
      || displayRows.value.some(row => row.rowId === rowId)
      || pinnedBottomRows.value.some(row => row.rowId === rowId)
  }

  const commitInlineEditWhenRenderedCellUnmounts = (): void => {
    const currentEditingCell = editingCell.value
    if (!currentEditingCell) {
      return
    }
    if (
      isRenderedEditingRow(currentEditingCell.rowId)
      && isRenderedEditingColumn(currentEditingCell.columnKey)
    ) {
      return
    }
    commitInlineEdit("none")
  }

  watch([displayRowsRevision, renderedColumns], () => {
    commitInlineEditWhenRenderedCellUnmounts()
  })

  isEditingCellForSelection = isEditingCell

  const editingCellRef = computed(() => editingCell.value)

  function buildFillProjectionContext(): DataGridAppFillProjectionContext {
    const snapshot = options.runtime.api.rows.getSnapshot() as {
      sortModel?: readonly DataGridSortState[]
      filterModel?: DataGridFilterSnapshot | null
      groupBy?: DataGridGroupBySpec | null
      groupExpansion?: DataGridGroupExpansionSnapshot
      pagination?: DataGridPaginationSnapshot
    }
    return {
      sortModel: snapshot.sortModel ?? [],
      filterModel: snapshot.filterModel ?? null,
      groupBy: snapshot.groupBy ?? null,
      groupExpansion: snapshot.groupExpansion ?? { expandedByDefault: false, toggledGroupKeys: [] },
      treeData: null,
      pivot: null,
      pagination: snapshot.pagination ?? {
        enabled: false,
        pageSize: 0,
        currentPage: 0,
        pageCount: 0,
        totalRowCount: 0,
        startIndex: 0,
        endIndex: 0,
      },
    }
  }

  function resolveRenderedBodyViewportRange(): DataGridCopyRange | null {
    const rows = displayRows.value
    if (rows.length === 0) {
      return null
    }
    const first = rows[0]
    const last = rows[rows.length - 1]
    const firstDisplayIndex = first && Number.isFinite(first.displayIndex)
      ? Math.max(0, Math.trunc(first.displayIndex))
      : null
    const lastDisplayIndex = last && Number.isFinite(last.displayIndex)
      ? Math.max(0, Math.trunc(last.displayIndex))
      : null
    const startRow = firstDisplayIndex != null
      ? firstDisplayIndex
      : viewportRowStart.value
    const endRow = lastDisplayIndex != null
      ? Math.max(startRow, lastDisplayIndex)
      : Math.max(startRow, startRow + rows.length - 1)
    return {
      startRow,
      endRow,
      startColumn: 0,
      endColumn: Math.max(0, options.visibleColumns.value.length - 1),
    }
  }

  async function refreshVisibleViewportAfterServerFill(
    payload: DataGridAppServerFillRefreshPayload = null,
  ): Promise<void> {
    const isServerFillInvalidation = (
      value: DataGridAppServerFillRefreshPayload | null | undefined,
    ): value is DataGridAppServerFillInvalidation => {
      return value != null && typeof value === "object" && "kind" in value
    }
    const runtimeRowModel = options.runtimeRowModel as unknown as {
      invalidateRange?: (range: { start: number; end: number }) => void
      invalidateRows?: (rowIds: readonly (string | number)[]) => void
      refresh?: () => Promise<void> | void
      getSnapshot?: () => { revision?: string | number | null } | null
    } | undefined
    const rowsApi = options.runtime.api.rows as unknown as {
      refresh?: () => Promise<void> | void
    }
    const latestRenderedViewportRange = latestRenderedBodyViewport.value
      ? {
          startRow: latestRenderedBodyViewport.value.startRow,
          endRow: latestRenderedBodyViewport.value.endRow,
          startColumn: 0,
          endColumn: Math.max(0, options.visibleColumns.value.length - 1),
        }
      : null
    const runtimeRenderedViewportRange = renderedViewportRange.value
      ? {
          startRow: renderedViewportRange.value.start,
          endRow: renderedViewportRange.value.end,
          startColumn: 0,
          endColumn: Math.max(0, options.visibleColumns.value.length - 1),
        }
      : null
    const displayRowsRenderedViewportRange = resolveRenderedBodyViewportRange()
    const selectedRenderedViewportRange = latestRenderedViewportRange
      ?? runtimeRenderedViewportRange
      ?? displayRowsRenderedViewportRange
      ?? {
        startRow: viewportRowStart.value,
        endRow: viewportRowEnd.value,
        startColumn: 0,
      endColumn: Math.max(0, options.visibleColumns.value.length - 1),
      }

    const normalizedInvalidationRange = payload != null && !isServerFillInvalidation(payload)
      ? normalizeViewportRangeLike(payload)
      : isServerFillInvalidation(payload) && payload.kind === "range"
        ? normalizeViewportRangeLike(payload.range)
        : null
    const invalidationRowIds = isServerFillInvalidation(payload) && payload.kind === "rows"
      ? payload.rowIds
      : null

    options.reportFillPlumbingDetail?.("server_fill_latest_rendered_viewport", formatRenderedBodyViewport(latestRenderedBodyViewport.value))
    options.reportFillPlumbingDetail?.("server_fill_runtime_rendered_viewport", formatRange(runtimeRenderedViewportRange))
    options.reportFillPlumbingDetail?.("server_fill_displayrows_rendered_viewport", formatRange(displayRowsRenderedViewportRange))
    options.reportFillPlumbingDetail?.("server_fill_selected_rendered_viewport", formatRange(selectedRenderedViewportRange))
    options.reportFillPlumbingDetail?.("server_fill_refresh_used_stored_rendered", latestRenderedViewportRange ? "yes" : "no")
    const fallbackInvalidationRange = normalizeViewportRangeLike({
      startRow: selectedRenderedViewportRange.startRow,
      endRow: selectedRenderedViewportRange.endRow,
    })
    const finalInvalidationRange = normalizedInvalidationRange ?? fallbackInvalidationRange
    options.reportFillPlumbingDetail?.("server_fill_raw_invalidation", payload ? JSON.stringify(payload) : "none")
    options.reportFillPlumbingDetail?.("server_fill_invalidation_range", normalizedInvalidationRange ? `${normalizedInvalidationRange.start}..${normalizedInvalidationRange.end}` : "none")
    options.reportFillPlumbingDetail?.("server_fill_normalized_invalidation", finalInvalidationRange ? `${finalInvalidationRange.start}..${finalInvalidationRange.end}` : "none")
    options.reportFillPlumbingDetail?.("server_fill_sync_input_range", formatRange(selectedRenderedViewportRange))
    options.reportFillPlumbingDetail?.("server_fill_runtime_rowModel_invalidate_type", typeof runtimeRowModel?.invalidateRange === "function" ? "function" : typeof runtimeRowModel?.invalidateRange)

    if (selectedRenderedViewportRange) {
      options.runtime.setViewportRange?.({
        start: selectedRenderedViewportRange.startRow,
        end: selectedRenderedViewportRange.endRow,
      })
      options.reportFillPlumbingDetail?.("server_fill_rendered_viewport", formatRange(selectedRenderedViewportRange))
    }

    const sourceRow1BeforeInvalidate = options.runtime.getBodyRowAtIndex(1)

    let invalidationApplied = false
    if (normalizedInvalidationRange && typeof runtimeRowModel?.invalidateRange === "function") {
      runtimeRowModel.invalidateRange(normalizedInvalidationRange)
      invalidationApplied = true
    } else if (invalidationRowIds && typeof runtimeRowModel?.invalidateRows === "function") {
      runtimeRowModel.invalidateRows(invalidationRowIds)
      invalidationApplied = true
    }
    const sourceRow1AfterInvalidate = options.runtime.getBodyRowAtIndex(1)
    options.reportFillPlumbingState?.("server_fill_invalidation_called", invalidationApplied)
    options.reportFillPlumbingDetail?.("server_fill_cache_row1_before_invalidation", sourceRow1BeforeInvalidate ? "yes" : "no")
    options.reportFillPlumbingDetail?.("server_fill_cache_row1_after_invalidation", sourceRow1AfterInvalidate ? "yes" : "no")
    options.reportFillPlumbingState?.("server_fill_invalidation_applied", invalidationApplied)
    if (!invalidationApplied && typeof rowsApi.refresh === "function") {
      await rowsApi.refresh()
    }
    if (selectedRenderedViewportRange) {
      syncRenderedRowsInRange({
        start: selectedRenderedViewportRange.startRow,
        end: selectedRenderedViewportRange.endRow,
      })
    }
    else {
      syncViewportFromDom()
    }
    await nextTick()
  }

  function formatRenderedBodyViewport(
    viewport: DataGridTableStageRenderedBodyViewport | null | undefined,
  ): string {
    if (!viewport) {
      return "none"
    }
    return `${viewport.startRow}..${viewport.endRow}`
  }

  function formatRange(range: DataGridCopyRange | null | undefined): string {
    if (!range) {
      return "none"
    }
    return `${range.startRow}..${range.endRow}`
  }

  function normalizeViewportRangeLike(
    range: DataGridCopyRange | { start?: unknown; end?: unknown; startRow?: unknown; endRow?: unknown } | null | undefined,
  ): { start: number; end: number } | null {
    if (!range) {
      return null
    }
    const candidate = range as { start?: unknown; end?: unknown; startRow?: unknown; endRow?: unknown }
    const rawStart = Number.isFinite(candidate.startRow)
      ? candidate.startRow
      : candidate.start
    const rawEnd = Number.isFinite(candidate.endRow)
      ? candidate.endRow
      : candidate.end
    const start = Number(rawStart)
    const end = Number(rawEnd ?? rawStart)
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return null
    }
    return {
      start: Math.max(0, Math.trunc(start)),
      end: Math.max(Math.max(0, Math.trunc(start)), Math.trunc(end)),
    }
  }

  function isVisibleViewportOverlap(range: DataGridCopyRange | null | undefined): boolean {
    if (!range) {
      return false
    }
    return range.endRow >= viewportRowStart.value && range.startRow <= viewportRowEnd.value
  }

  function isServerBackedStageRows(): boolean {
    const snapshot = options.runtimeRowModel?.getSnapshot?.() ?? options.runtime.api.rows.getSnapshot()
    const sparseDiagnostics = options.runtime.rowModel?.getSparseRowModelDiagnostics?.()
    return snapshot.kind === "server" || sparseDiagnostics != null
  }

  function isStageRangeFullyMaterialized(range: DataGridCopyRange): boolean {
    for (let rowIndex = range.startRow; rowIndex <= range.endRow; rowIndex += 1) {
      const row = selectableRuntime.getBodyRowAtIndex(rowIndex)
      if (!row || placeholderRows.isPlaceholderRow(row)) {
        return false
      }
    }
    return true
  }

  const canUndoStageHistory = (): boolean => {
    return canUndoHistory() || lastServerFillState.value === "committed"
  }

  const canRedoStageHistory = (): boolean => {
    return canRedoHistory() || lastServerFillState.value === "undone"
  }

  const delegatesServerFillHistoryToAdapter = (): boolean => {
    return typeof options.history?.recordServerFillTransaction === "function"
  }

  const runStageHistoryAction = async (direction: "undo" | "redo"): Promise<string | null> => {
    const actionLabel = direction === "undo" ? "Undo" : "Redo"
    try {
      let operationId: string | null = null
      if (lastServerFillOperation.value && (direction === "undo" || direction === "redo")) {
        const stateMatchesDirection = (
          (direction === "undo" && lastServerFillState.value === "committed")
          || (direction === "redo" && lastServerFillState.value === "undone")
        )
        if (stateMatchesDirection) {
          const operation = lastServerFillOperation.value
          const rowModel = options.runtimeRowModel?.dataSource
          const projection = buildFillProjectionContext()
          const handler = direction === "undo" ? rowModel?.undoFillOperation : rowModel?.redoFillOperation
          if (handler) {
            const result = await Promise.resolve(handler({
              operationId: operation.operationId,
              revision: operation.revision,
              projection,
            }))
            const refreshPayload = result?.invalidation ?? operation.affectedRange ?? null
            const invalidationRange = refreshPayload && !("kind" in refreshPayload)
              ? refreshPayload
              : refreshPayload && "kind" in refreshPayload && refreshPayload.kind === "range"
                ? refreshPayload.range
                : operation.affectedRange ?? null
            options.reportFillPlumbingDetail?.("server_fill_affected_range", formatRange(invalidationRange))
            options.reportFillPlumbingDetail?.("server_fill_visible_overlap", isVisibleViewportOverlap(invalidationRange) ? "yes" : "no")
            await refreshVisibleViewportAfterServerFill(refreshPayload)
            lastServerFillState.value = direction === "undo" ? "undone" : "committed"
            operationId = operation.operationId
          }
        }
      }
      if (!operationId) {
        operationId = await runIntentHistoryAction(direction)
      }
      options.reportFillWarning?.(operationId ? `${actionLabel} complete` : `Nothing to ${direction}`)
      return operationId
    } catch (error) {
      options.reportFillWarning?.(`${actionLabel} failed: ${error instanceof Error ? error.message : String(error)}`)
      throw error
    }
  }

  const applyStageRangeMove = async (
    baseRange: DataGridCopyRange,
    targetRange: DataGridCopyRange,
  ): Promise<boolean> => {
    const normalizedBaseRange = normalizeClipboardRange(baseRange)
    const normalizedTargetRange = normalizeClipboardRange(targetRange)
    if (!normalizedBaseRange || !normalizedTargetRange || rangesEqual(normalizedBaseRange, normalizedTargetRange)) {
      return false
    }
    if (
      isServerBackedStageRows()
      && (!isStageRangeFullyMaterialized(normalizedBaseRange) || !isStageRangeFullyMaterialized(normalizedTargetRange))
    ) {
      options.reportFillWarning?.("Range move includes unloaded rows. Load the full source and target ranges before moving.")
      return false
    }

    const sourceMatrix = buildFillMatrixFromRange(normalizedBaseRange)
    const sourceRowCount = normalizedBaseRange.endRow - normalizedBaseRange.startRow + 1
    const sourceColumnCount = normalizedBaseRange.endColumn - normalizedBaseRange.startColumn + 1
    const targetRowHasNonEmptyValue = new Map<number, boolean>()

    for (let rowOffset = 0; rowOffset < sourceRowCount; rowOffset += 1) {
      let hasNonEmptyValue = false
      for (let columnOffset = 0; columnOffset < sourceColumnCount; columnOffset += 1) {
        if ((sourceMatrix[rowOffset]?.[columnOffset] ?? "").length > 0) {
          hasNonEmptyValue = true
          break
        }
      }
      targetRowHasNonEmptyValue.set(normalizedTargetRange.startRow + rowOffset, hasNonEmptyValue)
    }

    const beforeSnapshot = captureHistorySnapshot()
    const rowPatchDataById = new Map<string | number, Record<string, unknown>>()
    let blocked = 0
    let applied = 0

    const getRowPatch = (rowId: string | number): Record<string, unknown> => {
      const current = rowPatchDataById.get(rowId)
      if (current) {
        return current
      }
      const next: Record<string, unknown> = {}
      rowPatchDataById.set(rowId, next)
      return next
    }

    for (let rowIndex = normalizedBaseRange.startRow; rowIndex <= normalizedBaseRange.endRow; rowIndex += 1) {
      const sourceRow = selectableRuntime.getBodyRowAtIndex(rowIndex)
      if (!sourceRow || sourceRow.kind === "group" || sourceRow.rowId == null || placeholderRows.isPlaceholderRow(sourceRow)) {
        continue
      }
      for (let columnIndex = normalizedBaseRange.startColumn; columnIndex <= normalizedBaseRange.endColumn; columnIndex += 1) {
        const columnKey = orderedVisibleColumns.value[columnIndex]?.key
        if (!columnKey || isRowSelectionColumnKey(columnKey)) {
          continue
        }
        getRowPatch(sourceRow.rowId)[columnKey] = ""
      }
    }

    for (let rowIndex = normalizedTargetRange.startRow; rowIndex <= normalizedTargetRange.endRow; rowIndex += 1) {
      let targetRow = selectableRuntime.getBodyRowAtIndex(rowIndex)
      if (placeholderRows.isPlaceholderRow(targetRow) && targetRowHasNonEmptyValue.get(rowIndex) === true) {
        targetRow = placeholderRows.ensureMaterializedRowAt(rowIndex, "paste")
      }
      for (let columnIndex = normalizedTargetRange.startColumn; columnIndex <= normalizedTargetRange.endColumn; columnIndex += 1) {
        const columnKey = orderedVisibleColumns.value[columnIndex]?.key
        if (!columnKey || isRowSelectionColumnKey(columnKey)) {
          continue
        }
        const rowOffset = rowIndex - normalizedTargetRange.startRow
        const columnOffset = columnIndex - normalizedTargetRange.startColumn
        const nextValue = sourceMatrix[rowOffset]?.[columnOffset] ?? ""

        if (!targetRow || targetRow.kind === "group" || targetRow.rowId == null || placeholderRows.isPlaceholderRow(targetRow)) {
          blocked += 1
          continue
        }
        getRowPatch(targetRow.rowId)[columnKey] = nextValue
        applied += 1
      }
    }

    if (applied <= 0 || rowPatchDataById.size === 0) {
      return false
    }

    await options.runtime.api.rows.applyEdits(Array.from(rowPatchDataById.entries()).map(([rowId, data]) => ({
      rowId,
      data: data as Partial<TRow>,
    })), { source: "grid" })
    applyClipboardSelectionRange(normalizedTargetRange)
    recordHistoryIntentTransaction({
      intent: "move",
      label: blocked > 0 ? `Move ${applied} cells (blocked ${blocked})` : `Move ${applied} cells`,
      affectedRange: normalizedTargetRange,
    }, beforeSnapshot)
    syncViewportFromDom()
    return true
  }

  const interactionControllerOptions = {
    mode: options.mode,
    enableFillHandle: options.enableFillHandle,
    enableRangeMove: options.enableRangeMove,
    enableCellSelection: options.enableCellSelection,
    runtime: selectableRuntime as never,
    totalRows: totalSelectableRows,
    visibleColumns: orderedVisibleColumns,
    viewportRowStart,
    selectionSnapshot: options.selectionSnapshot,
    bodyViewportRef,
    indexColumnWidth: effectiveIndexColumnWidth.value,
    resolveColumnWidth,
    resolveRowHeight: rowHeightMetrics.resolveRowHeight,
    resolveRowIndexAtOffset: rowHeightMetrics.resolveRowIndexAtOffset,
    normalizeRowId,
    normalizeCellCoord,
    resolveSelectionRange: resolveSelectionRangeForClipboard,
    applySelectionRange: applyClipboardSelectionRange,
    applyCellSelectionByCoord,
    setCellSelection,
    clearCellSelection,
    readCell: (row: import("@affino/datagrid-vue/headless").DataGridRowNode<TRow>, columnKey: string) => readStageCell(row, columnKey),
    isCellEditable: isSurfaceCellEditableByKey,
    cloneRowData: options.cloneRowData,
    resolveRowIndexById: resolveSelectableRowIndexById,
    isRowMaterializedAtIndex: (rowIndex: number) => {
      const row = selectableRuntime.getBodyRowAtIndex(rowIndex)
      return !!row && (row as { __placeholder?: boolean }).__placeholder !== true
    },
    resolveFillBoundary: (() => {
      const runtimeRowModel = options.runtimeRowModel
      const resolveFillBoundary = runtimeRowModel?.dataSource?.resolveFillBoundary
      options.reportFillPlumbingState?.("stage_runtime_rowmodel", typeof resolveFillBoundary === "function")
      if (typeof resolveFillBoundary !== "function") {
        return undefined
      }
      return async (request: DataGridAppResolveFillBoundaryRequest) => {
        const snapshot = options.runtime.api.rows.getSnapshot() as {
          sortModel?: readonly DataGridSortState[]
          filterModel?: DataGridFilterSnapshot | null
          groupBy?: DataGridGroupBySpec | null
          groupExpansion?: DataGridGroupExpansionSnapshot
          pagination?: DataGridPaginationSnapshot
        }
        return resolveFillBoundary({
          ...request,
          projection: {
            sortModel: snapshot.sortModel ?? [],
            filterModel: snapshot.filterModel ?? null,
            groupBy: snapshot.groupBy ?? null,
            groupExpansion: snapshot.groupExpansion ?? { expandedByDefault: false, toggledGroupKeys: [] },
            treeData: null,
            pivot: null,
            pagination: snapshot.pagination ?? {
              enabled: false,
              pageSize: 0,
              currentPage: 0,
              pageCount: 0,
              totalRowCount: 0,
              startIndex: 0,
              endIndex: 0,
            },
          },
        })
      }
    })(),
    runtimeRowModel: options.runtimeRowModel ?? null,
    reportFillWarning: options.reportFillWarning,
    reportCenterPaneDiagnostics: handleCenterPaneDiagnostics,
    reportFillPlumbingState: options.reportFillPlumbingState,
    reportFillPlumbingDetail: options.reportFillPlumbingDetail,
    ensureEditableRowAtIndex: rowIndex => placeholderRows.ensureMaterializedRowAt(rowIndex, "toggle"),
    captureRowsSnapshot: captureHistorySnapshot,
    captureRowsSnapshotForRowIds: captureHistorySnapshotForRowIds,
    recordIntentTransaction: (
      descriptor: { intent: string; label: string; affectedRange?: DataGridCopyRange | null },
      beforeSnapshot: unknown,
      afterSnapshotOverride?: unknown,
    ) => {
      lastServerFillOperation.value = null
      lastServerFillState.value = null
      recordHistoryIntentTransaction(descriptor, beforeSnapshot, afterSnapshotOverride)
    },
    recordServerFillTransaction: (descriptor: {
      intent: "fill"
      label: string
      affectedRange?: DataGridCopyRange | null
      operationId: string
      revision?: string | number | null
      mode: DataGridFillBehavior
    }) => {
      historyService.recordServerFillTransaction(descriptor)
      if (delegatesServerFillHistoryToAdapter()) {
        lastServerFillOperation.value = null
        lastServerFillState.value = null
        return
      }
      lastServerFillOperation.value = {
        operationId: descriptor.operationId,
        revision: descriptor.revision,
        affectedRange: descriptor.affectedRange ?? null,
        mode: descriptor.mode,
      }
      lastServerFillState.value = "committed"
    },
    clearPendingClipboardOperation,
    clearExternalPendingClipboardOperation: options.clearExternalPendingClipboardOperation,
    copySelectedCells,
    pasteSelectedCells,
    cutSelectedCells,
    normalizeClipboardRange,
    applyClipboardEdits,
    rangesEqual,
    buildFillMatrixFromRange,
    applyRangeMove: options.applyRangeMove ?? applyStageRangeMove,
    refreshServerFillViewport: refreshVisibleViewportAfterServerFill,
    syncViewport: () => syncViewportFromDom(),
    editingCell: editingCellRef,
    startInlineEdit,
    appendInlineEditTextInput,
    cancelInlineEdit,
    commitInlineEdit,
    canUndo: canUndoStageHistory,
    canRedo: canRedoStageHistory,
    runHistoryAction: runStageHistoryAction,
    ensureKeyboardActiveCellVisible,
    isContextMenuVisible: options.isContextMenuVisible,
    closeContextMenu: options.closeContextMenu,
    openContextMenuFromCurrentCell: options.openContextMenuFromCurrentCell,
    runRowIndexKeyboardAction: options.runRowIndexKeyboardAction,
    beginRowSelectionSession: rowSelectionService.beginRowSelectionSession,
    updateRowSelectionSession: rowSelectionService.updateRowSelectionSession,
    commitRowSelectionSession: rowSelectionService.commitRowSelectionSession,
    cancelRowSelectionSession: rowSelectionService.cancelRowSelectionSession,
    rowHeaderAction: options.rowHeaderAction,
    selectCellRangeByRowId: (rowId, extend) => {
      if (options.enableCellSelection?.value !== false) {
        rowSelectionService.selectCellRangeByRowId(rowId, extend)
      }
    },
    resolveRowSelectionTargetAtPoint: (pointer: { clientX: number; clientY: number }) => {
      if (typeof document === "undefined") return null
      const cell = document.elementFromPoint(pointer.clientX, pointer.clientY)
        ?.closest<HTMLElement>(".grid-cell[data-row-index]")
      const rowIndex = Number.parseInt(cell?.dataset.rowIndex ?? "", 10)
      if (!Number.isInteger(rowIndex)) return null
      return resolveSelectableRowAtIndex(rowIndex)?.rowId ?? null
    },
  } as Parameters<typeof useDataGridAppInteractionController<TRow, unknown>>[0]

  const interactionController = (
    useDataGridAppInteractionController<TRow, unknown>(interactionControllerOptions)
  ) as StageInteractionControllerResult<TRow>
  acquireRowSelectionInteractionOwner = interactionController.acquireInteractionOwner

  const {
    isPointerSelectingCells,
    isFillDragging,
    globalPointerListenersActive: interactionGlobalPointerListenersActive,
    fillPreviewRange,
    lastAppliedFill,
    isRangeMoving,
    selectionRange: interactionSelectionRange,
    rangeMovePreviewRange,
    stopPointerSelection,
    stopFillSelection,
    startFillHandleDrag,
    startFillHandleDoubleClick,
    applyLastFillBehavior,
    handleCellMouseDown,
    handleCellKeydown,
    handleRowIndexKeydown,
    handleRowIndexPointerDown,
    consumeRowSelectionClick,
    handleWindowMouseMove: handleInteractionWindowMouseMove,
    handleWindowMouseUp: handleInteractionWindowMouseUp,
    handleWindowPointerUp: handleInteractionWindowPointerUp,
    handleWindowPointerCancel: handleInteractionWindowPointerCancel,
    handleWindowBlur: handleInteractionWindowBlur,
    handleWindowContextMenuCapture: handleInteractionWindowContextMenuCapture,
    isCellInFillPreview,
    isFillHandleCell,
    clearSelectedCells,
    dispose: disposeInteractionController,
  } = interactionController

  const visualInteractionSelectionRange = computed(() => (
    isPointerSelectingCells.value
      ? interactionSelectionRange.value
      : null
  ))
  const autoSizeRows = computed<readonly TRow[]>(() => {
    void options.rowVersion.value
    return resolveDataGridTableStageAutoSizeRows({
      rowModel: options.runtimeRowModel,
      fallbackRows: options.sourceRows?.value ?? options.rows.value,
      sampleLimit: AUTO_RESIZE_SAMPLE_LIMIT,
    })
  })

  const viewportKeyboardService = useDataGridTableStageViewportKeyboard<TRow>({
    runtime: selectableRuntime,
    selectionSnapshot: options.selectionSnapshot,
    totalRows: totalBodyRows,
    orderedVisibleColumns,
    viewportRowStart,
    applySelectionRange: applyClipboardSelectionRange,
    handleCellKeydown,
  })
  const {
    isColumnResizing,
    startResize,
    handleResizeDoubleClick,
    applyColumnResizeFromPointer,
    stopColumnResize,
    dispose: disposeHeaderResize,
  } = useDataGridAppHeaderResize<TRow>({
    visibleColumns: orderedVisibleColumns,
    rows: autoSizeRows,
    persistColumnWidth: (columnKey, width) => {
      options.runtime.api.columns.setWidth(columnKey, width)
    },
    defaultColumnWidth: DEFAULT_COLUMN_WIDTH,
    minColumnWidth: MIN_COLUMN_WIDTH,
    autoSizeSampleLimit: AUTO_RESIZE_SAMPLE_LIMIT,
    autoSizeCharWidth: 7.2,
    autoSizeHorizontalPadding: 42,
    autoSizeMaxWidth: 640,
    isFillDragging: () => isFillDragging.value,
    stopFillSelection: () => {
      stopFillSelection(false)
    },
    isDragSelecting: () => isPointerSelectingCells.value,
    stopDragSelection: () => {
      stopPointerSelection()
    },
    readCellText: (row, columnKey) => {
      const value = (row as Record<string, unknown>)[columnKey]
      return value == null ? "" : String(value)
    },
  })

  const resizeColumnByKeyboard = (columnKey: string, direction: -1 | 1): boolean => {
    const nextWidth = resolveKeyboardColumnWidth(orderedVisibleColumns.value, columnKey, direction, {
      defaultWidth: DEFAULT_COLUMN_WIDTH,
      minWidth: MIN_COLUMN_WIDTH,
    })
    if (nextWidth == null) return false
    options.runtime.api.columns.setWidth(columnKey, nextWidth)
    return true
  }

  const globalPointerListenersActive = computed(() => (
    interactionGlobalPointerListenersActive.value
    || isColumnResizing.value
  ))

  const visualSelectionService = useDataGridTableStageVisualSelection({
    mode: options.mode,
    viewportRowStart,
    selectionAnchorCell,
    fillPreviewRange,
    isFillDragging,
    interactionSelectionRange: visualInteractionSelectionRange,
    resolveCommittedSelectionRange: resolveSelectionRangeForClipboard,
    resolveCommittedSelectionRanges: resolveSelectionRanges,
    isCommittedSelectionAnchorCell,
    isCommittedCellSelected,
    shouldHighlightCommittedSelectedCell,
    isCommittedCellOnSelectionEdge,
  })
  const { selectionRange, selectionRanges } = visualSelectionService

  const fillActionService = useDataGridTableStageFillAction({
    lastAppliedFill,
    selectionRange,
    isFillDragging,
  })

  const scrollSyncService = useDataGridTableStageScrollSync({
    isColumnResizing,
    applyColumnResizeFromPointer,
    stopColumnResize,
    handleInteractionWindowMouseMove,
    handleInteractionWindowMouseUp,
    handleInteractionWindowPointerUp,
    handleInteractionWindowPointerCancel,
    handleInteractionWindowBlur,
    handleInteractionWindowContextMenuCapture,
  })

  const stageServices = {
    columns: columnService,
    rowSelection: rowSelectionService,
    history: historyService,
    cellIo: cellIoService,
    viewportKeyboard: viewportKeyboardService,
    visualSelection: visualSelectionService,
    fillAction: fillActionService,
    scrollSync: scrollSyncService,
  } as const

  const {
    tableStageProps,
    tableStageContext,
  } = useDataGridTableStageBindings<TRow>({
    mode: options.mode,
    enableCellSelection: options.enableCellSelection,
    rowHeightMode: options.rowHeightMode,
    stickyGroupRows: options.stickyGroupRows ?? computed(() => ({
      enabled: false,
      mode: "root-only",
      transition: "push-off",
    })),
    hasGrouping: options.hasGrouping ?? computed(() => false),
    layoutMode: options.layoutMode,
    chromeSignature: options.chromeSignature,
    rendererPolicy: options.rendererPolicy,
    visibleColumns: orderedVisibleColumns,
    renderedColumns,
    displayRows,
    displayRowsRevision,
    runtimeRevision: runtimeRowModelRevision,
    projectionRevision: runtimeProjectionRevision,
    getBodyRowAtIndex: selectableRuntime.getBodyRowAtIndex,
    pinnedTopRows,
    pinnedBottomRows,
    sourceRows: options.sourceRows ?? options.rows,
    showRowIndex,
    rowHeaderAction: options.rowHeaderAction,
    rowHover: computed(() => options.rowHover?.value === true),
    stripedRows: computed(() => options.stripedRows?.value === true),
    columnFilterTextByKey: options.columnFilterTextByKey,
    filterRowEnabled: options.filterRowEnabled,
    filterRowDraftByKey: options.filterRowDraftByKey,
    updateFilterRowDraft: options.updateFilterRowDraft,
    applyFilterRowDraft: options.applyFilterRowDraft,
    cancelFilterRowDraft: options.cancelFilterRowDraft,
    scrollToColumn: options.runtime.scrollToColumn,
    gridContentStyle,
    mainTrackStyle,
    indexColumnStyle: stageIndexColumnStyle,
    stageStyle,
    bodyShellStyle,
    topSpacerHeight,
    bottomSpacerHeight,
    viewportRowStart,
    viewportRowEnd,
    virtualRowTotal: totalSelectableRows,
    baseRowHeight: options.normalizedBaseRowHeight,
    resolveRowHeight: rowHeightMetrics.resolveRowHeight,
    resolveRowOffset: rowHeightMetrics.resolveRowOffset,
    columnWindowStart: viewportColumnStart,
    leftColumnSpacerWidth,
    rightColumnSpacerWidth,
    editingCellValueRef: editingCellValue,
    editingCellInitialFilter,
    editingCellOpenOnMount,
    editingCellValidationMessage,
    editingCellPending,
    editingCellRejectedReason,
    selectionRange,
    selectionRanges,
    selectionAnchorCell,
    totalRowCount: totalSelectableRows,
    selectColumn: (columnIndex: number) => {
      const endRow = totalSelectableRows.value - 1
      if (endRow < 0 || columnIndex < 0 || columnIndex >= orderedVisibleColumns.value.length) return
      applyClipboardSelectionRange({ startRow: 0, endRow, startColumn: columnIndex, endColumn: columnIndex })
    },
    selectColumnRange: (startColumnIndex: number, endColumnIndex: number) => {
      const endRow = totalSelectableRows.value - 1
      if (endRow < 0) return
      const lastColumnIndex = orderedVisibleColumns.value.length - 1
      const startColumn = Math.max(0, Math.min(lastColumnIndex, startColumnIndex))
      const endColumn = Math.max(0, Math.min(lastColumnIndex, endColumnIndex))
      if (startColumn > lastColumnIndex || endColumn < 0) return
      applyClipboardSelectionRange({ startRow: 0, endRow, startColumn, endColumn })
    },
    selectCell: (rowIndex: number, columnIndex: number) => {
      if (rowIndex < 0 || rowIndex >= totalSelectableRows.value || columnIndex < 0 || columnIndex >= orderedVisibleColumns.value.length) return
      applyClipboardSelectionRange({ startRow: rowIndex, endRow: rowIndex, startColumn: columnIndex, endColumn: columnIndex })
    },
    selectColumnThroughRow: (rowIndex: number, columnIndex: number) => {
      if (rowIndex < 0 || rowIndex >= totalSelectableRows.value || columnIndex < 0 || columnIndex >= orderedVisibleColumns.value.length) return
      applyClipboardSelectionRange({ startRow: 0, endRow: rowIndex, startColumn: columnIndex, endColumn: columnIndex })
    },
    clearCellSelection,
    copySelectedCells,
    fillPreviewRange,
    rangeMovePreviewRange,
    customOverlays: lastServerFillCustomOverlays,
    reportCenterPaneDiagnostics: handleCenterPaneDiagnostics,
    fillHandleEnabled: computed(() => options.enableFillHandle.value),
    rangeMoveEnabled: computed(() => options.enableRangeMove.value),
    isFillDragging,
    isRangeMoving,
    headerViewportRef,
    bodyViewportRef,
    columnStyle: resolveStageColumnStyle,
    reorderColumnsByHeader: options.reorderColumnsByHeader,
    resizeColumnByKeyboard,
    toggleSortForColumn: options.toggleSortForColumn,
    handleHeaderColumnClick: options.handleHeaderColumnClick,
    sortIndicator: options.sortIndicator,
    setColumnFilterText: options.setColumnFilterText,
    columnMenuEnabled: options.columnMenuEnabled,
    columnMenuTrigger: options.columnMenuTrigger,
    columnMenuValueFilterEnabled: options.columnMenuValueFilterEnabled,
    columnMenuValueFilterRowLimit: options.columnMenuValueFilterRowLimit,
    columnMenuMaxFilterValues: options.columnMenuMaxFilterValues,
    resolveColumnMenuItems: options.resolveColumnMenuItems,
    resolveColumnMenuDisabledItems: options.resolveColumnMenuDisabledItems,
    resolveColumnMenuDisabledReasons: options.resolveColumnMenuDisabledReasons,
    resolveColumnMenuLabels: options.resolveColumnMenuLabels,
    resolveColumnMenuActionOptions: options.resolveColumnMenuActionOptions,
    resolveColumnMenuCustomItems: options.resolveColumnMenuCustomItems,
    isColumnFilterActive: options.isColumnFilterActive,
    isColumnGrouped: options.isColumnGrouped,
    resolveColumnGroupOrder: options.resolveColumnGroupOrder,
    resolveColumnMenuSortDirection: options.resolveColumnMenuSortDirection,
    resolveColumnMenuSelectedTokens: options.resolveColumnMenuSelectedTokens,
    resolveColumnMenuValueEntries: options.resolveColumnMenuValueEntries,
    applyColumnMenuSort: options.applyColumnMenuSort,
    applyColumnMenuPin: options.applyColumnMenuPin,
    applyColumnMenuGroupBy: options.applyColumnMenuGroupBy,
    applyColumnMenuFilter: options.applyColumnMenuFilter,
    clearColumnMenuFilter: options.clearColumnMenuFilter,
    resolveColumnMenuCondition: options.resolveColumnMenuCondition,
    applyColumnMenuCondition: options.applyColumnMenuCondition,
    clearColumnMenuCondition: options.clearColumnMenuCondition,
    activeColumnMenu,
    openColumnMenu,
    closeColumnMenu,
    handleViewportScroll,
    handleViewportKeydown: stageServices.viewportKeyboard.handleViewportKeydown,
    rowClass,
    isRowAutosizeProbe,
    rowStyle,
    isRowInPendingClipboardCut: options.isRowInPendingClipboardCut,
    isRowFocused: stageServices.rowSelection.isRowFocused,
    isRowCheckboxSelected: stageServices.rowSelection.isRowCheckboxSelected,
    allVisibleRowsSelected: stageServices.rowSelection.areAllVisibleRowsSelected,
    someVisibleRowsSelected: stageServices.rowSelection.areSomeVisibleRowsSelected,
    handleRowClick: stageServices.rowSelection.focusRow,
    handleRowIndexClick: stageServices.rowSelection.selectRowRange,
    handleRowCheckboxRange: stageServices.rowSelection.selectCheckboxRowRange,
    handleRowIndexPointerDown: (row: DataGridTableRow<TRow>, _rowOffset: number, event: PointerEvent) => {
      handleRowIndexPointerDown(event, row)
    },
    consumeRowSelectionClick,
    handleRowIndexKeydown,
    reorderRowsByIndex: options.reorderRowsByIndex,
    handleToggleAllVisibleRows: stageServices.rowSelection.toggleVisibleRowsSelected,
    toggleGroupRow: toggleGroupRowWithNotification,
    rowIndexLabel,
    startResize,
    handleResizeDoubleClick,
    startRowResize,
    autosizeRow,
    consumeRecentRowResizeInteraction,
    isCellSelected: stageServices.visualSelection.isCellSelected,
    isSelectionAnchorCell: stageServices.visualSelection.isSelectionAnchorCell,
    shouldHighlightSelectedCell: stageServices.visualSelection.shouldHighlightSelectedCell,
    isCellOnSelectionEdge: stageServices.visualSelection.isCellOnSelectionEdge,
    isCellInFillPreview,
    isCellInPendingClipboardRange,
    isCellOnPendingClipboardEdge,
    isEditingCell,
    isCellEditable: (row, rowOffset, column, _columnIndex) => {
      return isResolvedSurfaceCellEditable(
        row,
        column,
        () => isCellEditable(row, viewportRowStart.value + rowOffset, column),
      )
    },
    handleCellMouseDown,
    handleCellClick: stageServices.cellIo.handleCellClick,
    handleCellKeydown,
    startInlineEdit,
    updateEditingCellValue,
    isFillHandleCell,
    startFillHandleDrag,
    startFillHandleDoubleClick,
    fillActionAnchorCell: stageServices.fillAction.fillActionAnchorCell,
    fillActionBehavior: stageServices.fillAction.fillActionBehavior,
    applyFillActionBehavior: applyLastFillBehavior,
    handleEditorKeydown,
    handleEditorBlur,
    commitInlineEdit,
    cancelInlineEdit,
    readCell: stageServices.cellIo.readStageCell,
    readDisplayCell: stageServices.cellIo.readStageDisplayCell,
    cellClass: options.cellClass
      ? (row, rowOffset, column, columnIndex) => options.cellClass?.(
        row,
        viewportRowStart.value + rowOffset,
        column,
        columnIndex,
      )
      : undefined,
    cellStyle: options.cellStyle
      ? (row, rowOffset, column, columnIndex) => options.cellStyle?.(
        row,
        viewportRowStart.value + rowOffset,
        column,
        columnIndex,
      )
      : undefined,
  })

  useDataGridAppRuntimeSync({
    mode: options.mode,
    rows: options.rows,
    runtime: options.runtime as never,
    totalRows: totalSelectableRows,
    rowVersion: options.rowVersion,
    rowHeightMode: options.rowHeightMode,
    normalizedBaseRowHeight: options.normalizedBaseRowHeight,
    syncSelectionSnapshotFromRuntime: options.syncSelectionSnapshotFromRuntime,
    syncRowSelectionSnapshotFromRuntime,
    syncViewport: syncViewportFromDom,
    scheduleViewportSync,
    measureVisibleRowHeights,
    applyRowHeightSettings: options.applyRowHeightSettings,
  })

  useDataGridAppViewportLifecycle({
    bodyViewportRef,
    globalPointerListenersActive,
    syncViewport: syncViewportFromDom,
    handleWindowMouseMove: stageServices.scrollSync.handleWindowMouseMove,
    handleWindowMouseUp: stageServices.scrollSync.handleWindowMouseUp,
    handleWindowPointerUp: stageServices.scrollSync.handleWindowPointerUp,
    handleWindowPointerCancel: stageServices.scrollSync.handleWindowPointerCancel,
    handleWindowBlur: stageServices.scrollSync.handleWindowBlur,
    handleWindowContextMenuCapture: stageServices.scrollSync.handleWindowContextMenuCapture,
    cancelScheduledViewportSync,
    onAfterMount: () => {
      options.syncSelectionSnapshotFromRuntime()
      syncRowSelectionSnapshotFromRuntime()
      void nextTick(() => {
        options.applyRowHeightSettings()
        syncViewportFromDom()
      })
    },
    dispose: [
      disposeRowSizing,
      disposeHeaderResize,
      disposeInteractionController,
      rowSelectionService.dispose,
      stageServices.history.disposeIntentHistory,
    ],
  })

  return {
    tableStageProps,
    tableStageContext,
    historyController: {
      canUndo: canUndoStageHistory,
      canRedo: canRedoStageHistory,
      runHistoryAction: runStageHistoryAction,
    },
    syncViewportFromDom,
    copySelectedCells,
    pasteSelectedCells,
    cutSelectedCells,
    clearSelectedCells,
    captureHistorySnapshot,
    captureHistorySnapshotForRowIds,
    recordHistoryIntentTransaction,
    revealCellInComfortZone,
    isInteractionActive: globalPointerListenersActive,
    cancelTransientInteractions: () => {
      if (editingCellPending.value) return false
      stageServices.scrollSync.handleWindowPointerCancel({} as PointerEvent)
      cancelInlineEdit()
      return true
    },
  }
}
