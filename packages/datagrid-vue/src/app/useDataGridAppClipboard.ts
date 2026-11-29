import { ref, type Ref } from "vue"
import type {
  DataGridClientRowPatch,
  DataGridColumnSnapshot,
  DataGridRowNode,
  DataGridSelectionSnapshot,
  DataGridVirtualSelectionOperation,
  DataGridVirtualSelectionServerCapabilities,
} from "@affino/datagrid-core"
import {
  evaluateDataGridVirtualSelectionOperation,
  getDataGridSelectionMissingRowIntervals,
  validateDataGridCellDraftValue,
} from "@affino/datagrid-core"
import type { DataGridCopyRange } from "../advanced"
import { useDataGridClipboardBridge, useDataGridCopyRangeHelpers } from "../advanced"
import type { UseDataGridRuntimeResult } from "../composables/useDataGridRuntime"
import type { DataGridAppMode } from "./useDataGridAppControls"

export type DataGridAppPendingClipboardOperation = "none" | "copy" | "cut"
export type DataGridAppPendingClipboardEdge = "top" | "right" | "bottom" | "left"
export type DataGridAppPasteMode = "default" | "values"
export type DataGridAppClipboardPasteStatus = "idle" | "pending" | "rejected"

export type DataGridClipboardPasteResultStatus = "success" | "partial" | "rejected" | "no-op"
export type DataGridClipboardPasteRejectionReason = "invalid-value" | "non-editable" | "out-of-range" | "unsupported"

export interface DataGridClipboardPasteRejection {
  source: { row: number; column: number }
  target?: { rowId: string | number; columnKey: string }
  reason: DataGridClipboardPasteRejectionReason
}

/** Cell-level result for one clipboard paste. Counts always sum to attemptedCount. */
export interface DataGridClipboardPasteResult {
  status: DataGridClipboardPasteResultStatus
  attemptedCount: number
  appliedCount: number
  unchangedCount: number
  rejectedCount: number
  rejections: readonly DataGridClipboardPasteRejection[]
}

export interface DataGridAppPasteOptions {
  mode?: DataGridAppPasteMode
}

export interface DataGridAppClipboardPasteState {
  status: DataGridAppClipboardPasteStatus
  operationId: number | null
  trigger: "keyboard" | "context-menu" | null
  mode: DataGridAppPasteMode
  message: string | null
}

export interface DataGridAppServerClipboardOperationResult {
  ok: boolean
  message?: string | null
  payload?: string | null
}

export interface DataGridAppServerClipboardSourceRequest {
  operation: Exclude<DataGridAppPendingClipboardOperation, "none">
  trigger: "keyboard" | "context-menu"
  range: DataGridCopyRange
  ranges: readonly DataGridCopyRange[]
  columns: readonly string[]
  selectionSnapshot: DataGridSelectionSnapshot | null
}

export interface DataGridAppServerClipboardPasteRequest {
  trigger: "keyboard" | "context-menu"
  mode: DataGridAppPasteMode
  targetRanges: readonly DataGridCopyRange[]
  columns: readonly string[]
  matrix: readonly (readonly string[])[]
  pendingOperation: DataGridAppPendingClipboardOperation
  sourceRange: DataGridCopyRange | null
  selectionSnapshot: DataGridSelectionSnapshot | null
}

export interface DataGridAppServerClipboardOperations {
  capabilities?: DataGridVirtualSelectionServerCapabilities
  copy?: (request: DataGridAppServerClipboardSourceRequest) => DataGridAppServerClipboardOperationResult | Promise<DataGridAppServerClipboardOperationResult>
  cut?: (request: DataGridAppServerClipboardSourceRequest) => DataGridAppServerClipboardOperationResult | Promise<DataGridAppServerClipboardOperationResult>
  paste?: (request: DataGridAppServerClipboardPasteRequest) => DataGridAppServerClipboardOperationResult | Promise<DataGridAppServerClipboardOperationResult>
}

interface DataGridClipboardEditSummary {
  targetCells: number
  appliedCells: number
  blockedCells: number
  invalidCells: number
  skippedCells: number
  unchangedCells: number
  rejections: DataGridClipboardPasteRejection[]
}

export interface UseDataGridAppClipboardOptions<TRow, TSnapshot> {
  mode: Ref<DataGridAppMode>
  runtime: Pick<UseDataGridRuntimeResult<TRow>, "api" | "getBodyRowAtIndex">
  ensureEditableRowAtIndex?: (rowIndex: number) => DataGridRowNode<TRow> | null
  totalRows: Ref<number>
  visibleColumns: Ref<readonly DataGridColumnSnapshot[]>
  viewportRowStart: Ref<number>
  resolveSelectionRange: () => DataGridCopyRange | null
  resolveSelectionRanges?: () => readonly DataGridCopyRange[]
  resolveSelectionSnapshot?: () => DataGridSelectionSnapshot | null
  resolveCurrentCellCoord: () => { rowIndex: number; columnIndex: number } | null
  applySelectionRange: (range: DataGridCopyRange) => void
  clearCellSelection: () => void
  setLastAction?: (message: string) => void
  captureRowsSnapshot: () => TSnapshot
  captureRowsSnapshotForRowIds?: (rowIds: readonly (string | number)[]) => TSnapshot
  recordEditTransaction: (
    beforeSnapshot: TSnapshot,
    afterSnapshotOverride?: TSnapshot,
    label?: string,
  ) => void
  readCell: (row: DataGridRowNode<TRow>, columnKey: string) => string
  readClipboardCell?: (row: DataGridRowNode<TRow>, columnKey: string) => string
  isCellEditable: (
    row: DataGridRowNode<TRow>,
    rowIndex: number,
    columnKey: string,
    columnIndex: number,
  ) => boolean
  syncViewport: () => void
  applyClipboardEdits?: (
    range: DataGridCopyRange,
    matrix: string[][],
    options?: { recordHistory?: boolean; recordHistoryLabel?: string },
  ) => number | Promise<number>
  serverClipboardOperations?: DataGridAppServerClipboardOperations
  buildFillMatrixFromRange?: (range: DataGridCopyRange) => string[][]
  buildPasteSpecialMatrixFromRange?: (
    range: DataGridCopyRange,
    mode: Exclude<DataGridAppPasteMode, "default">,
  ) => string[][]
  onPasteResult?: (result: DataGridClipboardPasteResult) => void
}

export interface UseDataGridAppClipboardResult {
  pendingClipboardOperation: Ref<DataGridAppPendingClipboardOperation>
  pendingClipboardRange: Ref<DataGridCopyRange | null>
  pendingClipboardRanges: Ref<readonly DataGridCopyRange[]>
  clipboardPasteState: Ref<DataGridAppClipboardPasteState>
  normalizeClipboardRange: (range: DataGridCopyRange) => DataGridCopyRange | null
  applyClipboardEdits: (
    range: DataGridCopyRange,
    matrix: string[][],
    options?: { recordHistory?: boolean; recordHistoryLabel?: string },
  ) => number | Promise<number>
  rangesEqual: (left: DataGridCopyRange | null, right: DataGridCopyRange | null) => boolean
  buildFillMatrixFromRange: (range: DataGridCopyRange) => string[][]
  clearPendingClipboardOperation: (clearSelection: boolean, clearBufferedClipboardPayload?: boolean) => boolean
  copySelectedCells: (trigger?: "keyboard" | "context-menu") => Promise<boolean>
  pasteSelectedCells: (
    trigger?: "keyboard" | "context-menu",
    options?: DataGridAppPasteOptions,
  ) => Promise<boolean>
  cutSelectedCells: (trigger?: "keyboard" | "context-menu") => Promise<boolean>
  clearRejectedClipboardPaste: () => boolean
  isCellInPendingClipboardRange: (rowOffset: number, columnIndex: number) => boolean
  isCellOnPendingClipboardEdge: (
    rowOffset: number,
    columnIndex: number,
    edge: DataGridAppPendingClipboardEdge,
  ) => boolean
}

export function isDataGridRowMissingOrPlaceholder<TRow>(
  row: DataGridRowNode<TRow> | null | undefined,
): boolean {
  if (!row) {
    return true
  }
  return (row as { __placeholder?: boolean }).__placeholder === true
}

function createClipboardEditSummary(): DataGridClipboardEditSummary {
  return {
    targetCells: 0,
    appliedCells: 0,
    blockedCells: 0,
    invalidCells: 0,
    skippedCells: 0,
    unchangedCells: 0,
    rejections: [],
  }
}

function mergeClipboardEditSummaries(
  summaries: readonly DataGridClipboardEditSummary[],
): DataGridClipboardEditSummary {
  const merged = createClipboardEditSummary()
  for (const summary of summaries) {
    merged.targetCells += summary.targetCells
    merged.appliedCells += summary.appliedCells
    merged.blockedCells += summary.blockedCells
    merged.invalidCells += summary.invalidCells
    merged.skippedCells += summary.skippedCells
    merged.unchangedCells += summary.unchangedCells
    merged.rejections.push(...summary.rejections)
  }
  return merged
}

function countClipboardRangeCells(range: DataGridCopyRange): number {
  return Math.max(0, range.endRow - range.startRow + 1) * Math.max(0, range.endColumn - range.startColumn + 1)
}

function formatClipboardEditSummary(summary: DataGridClipboardEditSummary): string {
  if (summary.targetCells <= 0) {
    return "Paste skipped: no target cells"
  }
  const skippedTotal = summary.blockedCells + summary.invalidCells + summary.skippedCells
  if (summary.appliedCells <= 0) {
    const details: string[] = []
    if (summary.blockedCells > 0) {
      details.push(`${summary.blockedCells} blocked`)
    }
    if (summary.invalidCells > 0) {
      details.push(`${summary.invalidCells} invalid`)
    }
    if (summary.skippedCells > 0) {
      details.push(`${summary.skippedCells} skipped`)
    }
    return details.length > 0
      ? `Paste skipped: ${details.join(", ")}`
      : "Paste skipped: no editable cells"
  }
  if (skippedTotal <= 0) {
    return `Pasted ${summary.appliedCells}/${summary.targetCells} cells`
  }
  const details: string[] = []
  if (summary.blockedCells > 0) {
    details.push(`${summary.blockedCells} blocked`)
  }
  if (summary.invalidCells > 0) {
    details.push(`${summary.invalidCells} invalid`)
  }
  if (summary.skippedCells > 0) {
    details.push(`${summary.skippedCells} skipped`)
  }
  return `Pasted ${summary.appliedCells}/${summary.targetCells} cells; ${details.join(", ")}`
}

function toClipboardPasteResult(summary: DataGridClipboardEditSummary): DataGridClipboardPasteResult {
  const rejectedCount = summary.rejections.length
  const appliedCount = summary.appliedCells
  const unchangedCount = summary.unchangedCells
  const attemptedCount = appliedCount + unchangedCount + rejectedCount
  const status: DataGridClipboardPasteResultStatus = rejectedCount === 0
    ? appliedCount > 0 ? "success" : "no-op"
    : appliedCount + unchangedCount > 0 ? "partial" : "rejected"
  return { status, attemptedCount, appliedCount, unchangedCount, rejectedCount, rejections: summary.rejections }
}

function resolveClipboardRangeColumnKeys(
  range: DataGridCopyRange,
  columns: readonly DataGridColumnSnapshot[],
): readonly string[] {
  const keys: string[] = []
  for (let columnIndex = range.startColumn; columnIndex <= range.endColumn; columnIndex += 1) {
    const key = columns[columnIndex]?.key
    if (key) {
      keys.push(key)
    }
  }
  return keys
}

export function resolveMissingRowIndexInRange<TRow>(
  getBodyRowAtIndex: (rowIndex: number) => DataGridRowNode<TRow> | null | undefined,
  range: DataGridCopyRange,
): number | null {
  return getDataGridSelectionMissingRowIntervals(range, rowIndex => (
    !isDataGridRowMissingOrPlaceholder(getBodyRowAtIndex(rowIndex))
  ))[0]?.startRow ?? null
}

export function resolveGroupRowIndexInRange<TRow>(
  getBodyRowAtIndex: (rowIndex: number) => DataGridRowNode<TRow> | null | undefined,
  range: DataGridCopyRange,
): number | null {
  for (let rowIndex = range.startRow; rowIndex <= range.endRow; rowIndex += 1) {
    if (getBodyRowAtIndex(rowIndex)?.kind === "group") {
      return rowIndex
    }
  }
  return null
}

export interface DataGridVirtualSelectionOperationGuardResult {
  blocked: boolean
  message: string | null
  mode?: "materialized" | "server" | "virtual" | "blocked"
}

export interface ResolveDataGridVirtualSelectionOperationGuardOptions {
  range?: DataGridCopyRange | null
  capabilities?: DataGridVirtualSelectionServerCapabilities
  allowServerDelegation?: boolean
  blockedMessage?: string
  serverUnavailableMessage?: string
  staleMessage?: string
}

function dataGridCopyRangesEqual(left: DataGridCopyRange, right: DataGridCopyRange): boolean {
  return (
    left.startRow === right.startRow
    && left.endRow === right.endRow
    && left.startColumn === right.startColumn
    && left.endColumn === right.endColumn
  )
}

function selectionSnapshotRangeToClipboardRange(
  range: DataGridSelectionSnapshot["ranges"][number],
): DataGridCopyRange {
  return {
    startRow: range.startRow,
    endRow: range.endRow,
    startColumn: range.startCol,
    endColumn: range.endCol,
  }
}

export function resolveDataGridVirtualSelectionOperationGuard(
  operation: DataGridVirtualSelectionOperation,
  snapshot: DataGridSelectionSnapshot | null | undefined,
  normalizeRange: (range: DataGridCopyRange) => DataGridCopyRange | null,
  options: ResolveDataGridVirtualSelectionOperationGuardOptions = {},
): DataGridVirtualSelectionOperationGuardResult {
  const ranges = snapshot?.ranges ?? []
  if (ranges.length === 0) {
    return { blocked: false, message: null, mode: "materialized" }
  }
  const expectedRange = options.range ? normalizeRange(options.range) : null
  const activeRangeIndex = Math.max(0, Math.min(ranges.length - 1, snapshot?.activeRangeIndex ?? 0))
  const activeRange = ranges[activeRangeIndex]
  const candidates = activeRange
    ? [activeRange, ...ranges.filter((_, index) => index !== activeRangeIndex)]
    : ranges

  for (const candidate of candidates) {
    const virtual = candidate.virtual
    if (!virtual?.isVirtualSelection) {
      continue
    }
    const candidateRange = normalizeRange(selectionSnapshotRangeToClipboardRange(candidate))
    if (!candidateRange) {
      continue
    }
    if (expectedRange && !dataGridCopyRangesEqual(candidateRange, expectedRange)) {
      continue
    }
    if (virtual.projectionStale) {
      return {
        blocked: true,
        message: options.staleMessage
          ?? "Selected range changed after projection update. Refresh or reselect before using this operation.",
      }
    }
    const decision = evaluateDataGridVirtualSelectionOperation(
      operation,
      virtual.coverage,
      options.capabilities,
    )
    if (!decision.allowed) {
      return {
        blocked: true,
        message: options.blockedMessage ?? decision.reason,
        mode: decision.mode,
      }
    }
    if (decision.mode === "server") {
      if (options.allowServerDelegation) {
        return { blocked: false, message: null, mode: "server" }
      }
      return {
        blocked: true,
        message: options.serverUnavailableMessage ?? "Selected range requires a server operation.",
        mode: decision.mode,
      }
    }
    return { blocked: false, message: null, mode: decision.mode }
  }

  return { blocked: false, message: null, mode: "materialized" }
}

export function useDataGridAppClipboard<TRow, TSnapshot>(
  options: UseDataGridAppClipboardOptions<TRow, TSnapshot>,
): UseDataGridAppClipboardResult {
  const getBodyRowAtIndex = (rowIndex: number): DataGridRowNode<TRow> | undefined => {
    const runtime = options.runtime as typeof options.runtime & {
      getBodyRowAtIndex?: (index: number) => DataGridRowNode<TRow> | null
    }
    return runtime.getBodyRowAtIndex?.(rowIndex) ?? options.runtime.api.rows.get(rowIndex) ?? undefined
  }

  const copiedSelectionRange = ref<DataGridCopyRange | null>(null)
  const lastCopiedPayload = ref("")
  const pendingClipboardOperation = ref<DataGridAppPendingClipboardOperation>("none")
  const pendingClipboardRange = ref<DataGridCopyRange | null>(null)
  const pendingClipboardRanges = ref<readonly DataGridCopyRange[]>([])
  let nextClipboardPasteOperationId = 0
  let pasteCollectionCache: Map<string, { matrix: string[][]; collection: ReturnType<typeof collectClipboardEdits> }> | null = null
  const clipboardPasteState = ref<DataGridAppClipboardPasteState>({
    status: "idle",
    operationId: null,
    trigger: null,
    mode: "default",
    message: null,
  })

  const normalizeClipboardRange = (range: DataGridCopyRange): DataGridCopyRange | null => {
    const rowCount = options.totalRows.value
    const columnCount = options.visibleColumns.value.length
    if (rowCount <= 0 || columnCount <= 0) {
      return null
    }
    const startRow = Math.max(0, Math.min(rowCount - 1, Math.trunc(Math.min(range.startRow, range.endRow))))
    const endRow = Math.max(0, Math.min(rowCount - 1, Math.trunc(Math.max(range.startRow, range.endRow))))
    const startColumn = Math.max(0, Math.min(columnCount - 1, Math.trunc(Math.min(range.startColumn, range.endColumn))))
    const endColumn = Math.max(0, Math.min(columnCount - 1, Math.trunc(Math.max(range.startColumn, range.endColumn))))
    if (startRow > endRow || startColumn > endColumn) {
      return null
    }
    return {
      startRow,
      endRow,
      startColumn,
      endColumn,
    }
  }

  const copyRangeHelpers = useDataGridCopyRangeHelpers({
    resolveSelectionRange: options.resolveSelectionRange,
    resolveCurrentCellCoord: options.resolveCurrentCellCoord,
  })

  const clipboardBridge = useDataGridClipboardBridge<DataGridRowNode<TRow>, DataGridCopyRange>({
    copiedSelectionRange,
    lastCopiedPayload,
    resolveCopyRange: copyRangeHelpers.resolveCopyRange,
    getRowAtIndex: rowIndex => getBodyRowAtIndex(rowIndex),
    getColumnKeyAtIndex: columnIndex => options.visibleColumns.value[columnIndex]?.key ?? null,
    getCellValue: (row, columnKey) => (
      options.readClipboardCell
        ? options.readClipboardCell(row, columnKey)
        : options.readCell(row, columnKey)
    ),
    setLastAction: message => {
      options.setLastAction?.(message)
    },
    closeContextMenu: () => undefined,
  })

  const resolveServerClipboardCapabilities = (): DataGridVirtualSelectionServerCapabilities => ({
    ...(options.serverClipboardOperations?.capabilities ?? {}),
    copy: options.serverClipboardOperations?.capabilities?.copy ?? (typeof options.serverClipboardOperations?.copy === "function"),
    cut: options.serverClipboardOperations?.capabilities?.cut ?? (typeof options.serverClipboardOperations?.cut === "function"),
    paste: options.serverClipboardOperations?.capabilities?.paste ?? (typeof options.serverClipboardOperations?.paste === "function"),
  })

  const beginClipboardPasteOperation = (
    trigger: "keyboard" | "context-menu",
    mode: DataGridAppPasteMode,
  ): number | null => {
    if (clipboardPasteState.value.status === "pending") {
      options.setLastAction?.("Paste already in progress")
      return null
    }
    nextClipboardPasteOperationId += 1
    clipboardPasteState.value = {
      status: "pending",
      operationId: nextClipboardPasteOperationId,
      trigger,
      mode,
      message: "Paste pending",
    }
    return nextClipboardPasteOperationId
  }

  const completeClipboardPasteOperation = (operationId: number): void => {
    if (clipboardPasteState.value.operationId !== operationId) {
      return
    }
    clipboardPasteState.value = {
      status: "idle",
      operationId: null,
      trigger: null,
      mode: "default",
      message: null,
    }
  }

  const rejectClipboardPasteOperation = (
    operationId: number,
    trigger: "keyboard" | "context-menu",
    mode: DataGridAppPasteMode,
    error: unknown,
  ): void => {
    const message = error instanceof Error && error.message.trim().length > 0
      ? error.message
      : "Paste failed"
    clipboardPasteState.value = {
      status: "rejected",
      operationId,
      trigger,
      mode,
      message,
    }
    options.setLastAction?.(`Paste failed: ${message}`)
  }

  const clearRejectedClipboardPaste = (): boolean => {
    if (clipboardPasteState.value.status !== "rejected") {
      return false
    }
    clipboardPasteState.value = {
      status: "idle",
      operationId: null,
      trigger: null,
      mode: "default",
      message: null,
    }
    return true
  }

  const collectClipboardEdits = (
    range: DataGridCopyRange,
    matrix: string[][],
  ): {
    normalizedRange: DataGridCopyRange | null
    updates: DataGridClientRowPatch<TRow>[]
    summary: DataGridClipboardEditSummary
  } => {
    const summary = createClipboardEditSummary()
    const normalized = normalizeClipboardRange(range)
    if (!normalized) {
      return { normalizedRange: null, updates: [], summary }
    }
    const cacheKey = `${normalized.startRow}:${normalized.endRow}:${normalized.startColumn}:${normalized.endColumn}`
    const cached = pasteCollectionCache?.get(cacheKey)
    if (cached?.matrix === matrix) {
      return cached.collection
    }
    summary.targetCells = countClipboardRangeCells(normalized)
    const matrixHeight = Math.max(1, matrix.length)
    const matrixWidth = Math.max(1, matrix[0]?.length ?? 1)
    const editsByRowId = new Map<string | number, Record<string, unknown>>()
    const targetColumnCount = normalized.endColumn - normalized.startColumn + 1
    for (let rowIndex = normalized.startRow; rowIndex <= normalized.endRow; rowIndex += 1) {
      const row = options.ensureEditableRowAtIndex?.(rowIndex) ?? getBodyRowAtIndex(rowIndex)
      if (!row || row.rowId == null || row.kind === "group") {
        summary.blockedCells += targetColumnCount
        for (let columnOffset = 0; columnOffset < targetColumnCount; columnOffset += 1) {
          summary.rejections.push({
            source: { row: (rowIndex - normalized.startRow) % matrixHeight, column: columnOffset % matrixWidth },
            reason: "unsupported",
          })
        }
        continue
      }
      for (let columnIndex = normalized.startColumn; columnIndex <= normalized.endColumn; columnIndex += 1) {
        const rowOffset = rowIndex - normalized.startRow
        const columnOffset = columnIndex - normalized.startColumn
        const source = { row: rowOffset % matrixHeight, column: columnOffset % matrixWidth }
        const columnKey = options.visibleColumns.value[columnIndex]?.key
        if (!columnKey) {
          summary.skippedCells += 1
          summary.rejections.push({ source, reason: "out-of-range" })
          continue
        }
        if (!options.isCellEditable(row, rowIndex, columnKey, columnIndex)) {
          summary.blockedCells += 1
          summary.rejections.push({ source, target: { rowId: row.rowId, columnKey }, reason: "non-editable" })
          continue
        }
        const column = options.visibleColumns.value[columnIndex]
        if (!column) {
          summary.skippedCells += 1
          continue
        }
        const value = matrix[source.row]?.[source.column] ?? ""
        const valueResolution = options.runtime.api.cells?.resolveValue?.({
          rowId: row.rowId,
          columnKey,
          purpose: "source",
        })
        const writeTarget = valueResolution?.status === "available"
          ? valueResolution.writeTarget
          : typeof column.column?.valueSetter === "function"
            || typeof column.column?.accessor === "function"
            || typeof column.column?.valueGetter === "function"
            ? null
            : { kind: "row-patch" as const, key: typeof column.column?.field === "string" && column.column.field.length > 0 ? column.column.field : columnKey }
        if (writeTarget?.kind !== "row-patch") {
          summary.blockedCells += 1
          summary.rejections.push({ source, target: { rowId: row.rowId, columnKey }, reason: "unsupported" })
          continue
        }
        const validation = validateDataGridCellDraftValue({
          column: column.column ?? { key: column.key },
          row: row.data,
          draft: value,
        })
        if (!validation.valid) {
          summary.invalidCells += 1
          summary.rejections.push({ source, target: { rowId: row.rowId, columnKey }, reason: "invalid-value" })
          continue
        }
        const currentValue = (row.data as Record<string, unknown>)[writeTarget.key]
        if (Object.is(currentValue, validation.value) || (currentValue == null && validation.value === "")) {
          summary.unchangedCells += 1
          continue
        }
        const current = editsByRowId.get(row.rowId) ?? {}
        current[writeTarget.key] = validation.value
        editsByRowId.set(row.rowId, current)
        summary.appliedCells += 1
      }
    }
    const collection = {
      normalizedRange: normalized,
      updates: Array.from(editsByRowId.entries(), ([rowId, data]) => ({
        rowId,
        data: data as Partial<TRow>,
      })),
      summary,
    }
    pasteCollectionCache?.set(cacheKey, { matrix, collection })
    return collection
  }

  const customApplyClipboardEdits = options.applyClipboardEdits

  const resolveProjectionRevision = (): number | null => {
    const snapshot = options.runtime.api.rows.getSnapshot?.()
    return snapshot?.projection?.recomputeVersion ?? snapshot?.projection?.version ?? null
  }

  const resolveColumnOrderRevision = (): number | null => options.runtime.api.columns?.getSnapshot?.().orderRevision ?? null

  const applyClipboardEdits = customApplyClipboardEdits ?? (async (
    range: DataGridCopyRange,
    matrix: string[][],
    applyOptions: { recordHistory?: boolean; recordHistoryLabel?: string } = {},
  ): Promise<number> => {
    const { normalizedRange: normalized, updates, summary } = collectClipboardEdits(range, matrix)
    if (!normalized) {
      return 0
    }
    if (updates.length === 0) {
      options.setLastAction?.(formatClipboardEditSummary(summary))
      return 0
    }

    const rowIds = Array.from(new Set(updates.map(update => update.rowId)))
    const beforeSnapshot = applyOptions.recordHistory === false
      ? null
      : (options.captureRowsSnapshotForRowIds?.(rowIds) ?? options.captureRowsSnapshot())
    const afterSnapshot = beforeSnapshot != null
      ? buildAfterEditSnapshot(beforeSnapshot, updates)
      : null
    const beforeProjectionRevision = resolveProjectionRevision()
    const beforeColumnOrderRevision = resolveColumnOrderRevision()
    await options.runtime.api.rows.applyEdits(updates, { source: "grid" })
    const afterProjectionRevision = resolveProjectionRevision()
    if (beforeProjectionRevision === afterProjectionRevision
      && beforeColumnOrderRevision === resolveColumnOrderRevision()) options.applySelectionRange(normalized)
    else options.clearCellSelection()
    if (beforeSnapshot != null) {
      options.recordEditTransaction(
        beforeSnapshot,
        afterSnapshot ?? undefined,
        applyOptions.recordHistoryLabel,
      )
    }
    options.setLastAction?.(formatClipboardEditSummary(summary))
    return updates.length
  })

  const rangesEqual = (left: DataGridCopyRange | null, right: DataGridCopyRange | null): boolean => {
    if (!left || !right) {
      return left === right
    }
    return (
      left.startRow === right.startRow
      && left.endRow === right.endRow
      && left.startColumn === right.startColumn
      && left.endColumn === right.endColumn
    )
  }

  const collectAffectedRowIds = (ranges: readonly (DataGridCopyRange | null | undefined)[]): readonly (string | number)[] => {
    const rowIds = new Set<string | number>()
    for (const candidateRange of ranges) {
      const range = candidateRange ? normalizeClipboardRange(candidateRange) : null
      if (!range) {
        continue
      }
      for (let rowIndex = range.startRow; rowIndex <= range.endRow; rowIndex += 1) {
        const rowId = getBodyRowAtIndex(rowIndex)?.rowId
        if (typeof rowId === "string" || typeof rowId === "number") {
          rowIds.add(rowId)
        }
      }
    }
    return Array.from(rowIds)
  }

  const captureBeforeEditSnapshot = (ranges: readonly (DataGridCopyRange | null | undefined)[]): TSnapshot => {
    const rowIds = collectAffectedRowIds(ranges)
    if (rowIds.length > 0 && typeof options.captureRowsSnapshotForRowIds === "function") {
      return options.captureRowsSnapshotForRowIds(rowIds)
    }
    return options.captureRowsSnapshot()
  }

  const buildAfterEditSnapshot = (
    beforeSnapshot: TSnapshot,
    updates: readonly DataGridClientRowPatch<TRow>[],
  ): TSnapshot => {
    if (!beforeSnapshot || typeof beforeSnapshot !== "object") {
      return beforeSnapshot
    }
    const snapshot = beforeSnapshot as { rows?: Array<{ rowId: string | number; row: TRow }> }
    if (!Array.isArray(snapshot.rows)) {
      return beforeSnapshot
    }
    const updatesByRowId = new Map<string | number, Partial<TRow>>()
    for (const update of updates) {
      updatesByRowId.set(update.rowId, update.data)
    }
    return {
      ...(beforeSnapshot as Record<string, unknown>),
      rows: snapshot.rows.map(entry => {
        const patch = updatesByRowId.get(entry.rowId)
        if (!patch) {
          return entry
        }
        return {
          ...entry,
          row: {
            ...(entry.row as Record<string, unknown>),
            ...patch,
          } as TRow,
        }
      }),
    } as TSnapshot
  }

  const normalizeClipboardRanges = (
    ranges: readonly (DataGridCopyRange | null | undefined)[],
  ): DataGridCopyRange[] => {
    const normalizedRanges: DataGridCopyRange[] = []
    const seenRanges = new Set<string>()
    for (const range of ranges) {
      const normalized = range ? normalizeClipboardRange(range) : null
      if (!normalized) {
        continue
      }
      const key = [
        normalized.startRow,
        normalized.endRow,
        normalized.startColumn,
        normalized.endColumn,
      ].join(":")
      if (seenRanges.has(key)) {
        continue
      }
      seenRanges.add(key)
      normalizedRanges.push(normalized)
    }
    return normalizedRanges
  }

  const mergeClipboardUpdates = (
    updates: readonly DataGridClientRowPatch<TRow>[],
  ): DataGridClientRowPatch<TRow>[] => {
    const updatesByRowId = new Map<string | number, Partial<TRow>>()
    for (const update of updates) {
      const current = updatesByRowId.get(update.rowId) ?? {}
      updatesByRowId.set(update.rowId, {
        ...(current as Record<string, unknown>),
        ...(update.data as Record<string, unknown>),
      } as Partial<TRow>)
    }
    return Array.from(updatesByRowId.entries(), ([rowId, data]) => ({ rowId, data }))
  }

  const resolveUnmaterializableTargetRowIndexInRange = (range: DataGridCopyRange): number | null => {
    for (let rowIndex = range.startRow; rowIndex <= range.endRow; rowIndex += 1) {
      const row = getBodyRowAtIndex(rowIndex)
      if (!row) {
        return rowIndex
      }
      if (isDataGridRowMissingOrPlaceholder(row) && !options.ensureEditableRowAtIndex) {
        return rowIndex
      }
    }
    return null
  }

  const applyClipboardEditsToRanges = async (
    ranges: readonly DataGridCopyRange[],
    matrix: string[][],
    applyOptions: { recordHistory?: boolean; recordHistoryLabel?: string } = {},
  ): Promise<number> => {
    const normalizedRanges = normalizeClipboardRanges(ranges)
    if (normalizedRanges.length === 0) {
      return 0
    }
    if (normalizedRanges.length === 1 && normalizedRanges[0]) {
      return applyClipboardEdits(normalizedRanges[0], matrix, applyOptions)
    }

    if (customApplyClipboardEdits) {
      const beforeSnapshot = applyOptions.recordHistory === false
        ? null
        : captureBeforeEditSnapshot(normalizedRanges)
      let appliedRows = 0
      for (const range of normalizedRanges) {
        appliedRows += await customApplyClipboardEdits(range, matrix, {
          ...applyOptions,
          recordHistory: false,
        })
      }
      if (appliedRows <= 0) {
        return 0
      }
      if (beforeSnapshot != null) {
        options.recordEditTransaction(
          beforeSnapshot,
          undefined,
          applyOptions.recordHistoryLabel,
        )
      }
      return appliedRows
    }

    const collections = normalizedRanges.map(range => collectClipboardEdits(range, matrix))
    const summary = mergeClipboardEditSummaries(collections.map(collection => collection.summary))
    const updates = mergeClipboardUpdates(collections.flatMap(collection => collection.updates))
    if (updates.length === 0) {
      options.setLastAction?.(formatClipboardEditSummary(summary))
      return 0
    }

    const beforeSnapshot = applyOptions.recordHistory === false
      ? null
      : captureBeforeEditSnapshot(normalizedRanges)
    const afterSnapshot = beforeSnapshot != null
      ? buildAfterEditSnapshot(beforeSnapshot, updates)
      : null
    await options.runtime.api.rows.applyEdits(updates, { source: "grid" })
    if (beforeSnapshot != null) {
      options.recordEditTransaction(
        beforeSnapshot,
        afterSnapshot ?? undefined,
        applyOptions.recordHistoryLabel,
      )
    }
    options.setLastAction?.(formatClipboardEditSummary(summary))
    return updates.length
  }

  const resolvePasteTargetRanges = (
    activeCoord: { rowIndex: number; columnIndex: number },
    matrixHeight: number,
    matrixWidth: number,
    pendingOperation: DataGridAppPendingClipboardOperation,
  ): DataGridCopyRange[] => {
    const selected = options.resolveSelectionRange()
    if (pendingOperation !== "cut" && matrixHeight === 1 && matrixWidth === 1) {
      const selectionRanges = normalizeClipboardRanges([
        ...(options.resolveSelectionRanges?.() ?? []),
        ...(selected ? [selected] : []),
      ])
      if (selectionRanges.length > 0) {
        return selectionRanges
      }
    }

    const targetRange = selected && matrixHeight === 1 && matrixWidth === 1 && copyRangeHelpers.isMultiCellSelection(selected)
      ? selected
      : {
          startRow: activeCoord.rowIndex,
          endRow: activeCoord.rowIndex + matrixHeight - 1,
          startColumn: activeCoord.columnIndex,
          endColumn: activeCoord.columnIndex + matrixWidth - 1,
        }
    const normalizedTargetRange = normalizeClipboardRange(targetRange)
    return normalizedTargetRange ? [normalizedTargetRange] : []
  }

  const buildFillMatrixFromRange = options.buildFillMatrixFromRange ?? ((range: DataGridCopyRange): string[][] => {
    const matrix: string[][] = []
    for (let rowIndex = range.startRow; rowIndex <= range.endRow; rowIndex += 1) {
      const row = getBodyRowAtIndex(rowIndex)
      if (!row || row.kind === "group") {
        matrix.push([])
        continue
      }
      const rowValues: string[] = []
      for (let columnIndex = range.startColumn; columnIndex <= range.endColumn; columnIndex += 1) {
        const columnKey = options.visibleColumns.value[columnIndex]?.key
        rowValues.push(columnKey ? options.readCell(row, columnKey) : "")
      }
      matrix.push(rowValues)
    }
    return matrix
  })

  const clearPendingClipboardOperation = (
    clearSelection: boolean,
    clearBufferedClipboardPayload = false,
  ): boolean => {
    if (pendingClipboardOperation.value === "none" && !pendingClipboardRange.value) {
      return false
    }
    pendingClipboardOperation.value = "none"
    pendingClipboardRange.value = null
    pendingClipboardRanges.value = []
    if (clearBufferedClipboardPayload) {
      copiedSelectionRange.value = null
      lastCopiedPayload.value = ""
    }
    clipboardBridge.clearCopiedSelectionFlash()
    if (clearSelection) {
      options.clearCellSelection()
    }
    return true
  }

  const stageClipboardOperation = async (
    operation: Exclude<DataGridAppPendingClipboardOperation, "none">,
    trigger: "keyboard" | "context-menu",
  ): Promise<boolean> => {
    if (options.mode.value !== "base") {
      return false
    }
    const preflightRange = copyRangeHelpers.resolveCopyRange()
    if (preflightRange) {
      const selectionSnapshot = options.resolveSelectionSnapshot?.() ?? null
      const virtualGuard = resolveDataGridVirtualSelectionOperationGuard(
        operation,
        selectionSnapshot,
        normalizeClipboardRange,
        {
          range: preflightRange,
          capabilities: resolveServerClipboardCapabilities(),
          allowServerDelegation: typeof options.serverClipboardOperations?.[operation] === "function",
          blockedMessage: "Selected range includes unloaded rows. Load rows or use server export.",
          serverUnavailableMessage: "Selected range requires server export. Server clipboard delegation is not configured.",
        },
      )
      if (virtualGuard.blocked) {
        options.setLastAction?.(virtualGuard.message ?? "Selected range cannot be copied.")
        return false
      }
      if (virtualGuard.mode === "server") {
        const sourceRange = normalizeClipboardRange(preflightRange)
        const delegate = options.serverClipboardOperations?.[operation]
        if (!sourceRange || !delegate) {
          options.setLastAction?.("Selected range requires server export. Server clipboard delegation is not configured.")
          return false
        }
        const sourceRanges = normalizeClipboardRanges([
          ...(options.resolveSelectionRanges?.() ?? []),
          sourceRange,
        ])
        const result = await delegate({
          operation,
          trigger,
          range: sourceRange,
          ranges: sourceRanges.length > 0 ? sourceRanges : [sourceRange],
          columns: resolveClipboardRangeColumnKeys(sourceRange, options.visibleColumns.value),
          selectionSnapshot,
        })
        if (!result.ok) {
          options.setLastAction?.(result.message ?? "Server clipboard operation failed.")
          return false
        }
        if (typeof result.payload === "string") {
          lastCopiedPayload.value = result.payload
        }
        pendingClipboardOperation.value = operation
        pendingClipboardRange.value = sourceRange
        pendingClipboardRanges.value = sourceRanges.length > 0 ? sourceRanges : [sourceRange]
        clipboardBridge.flashCopiedSelection(sourceRange)
        options.setLastAction?.(result.message ?? (
          operation === "copy"
            ? "Server copied selected range"
            : "Server staged selected range for cut"
        ))
        return true
      }
      const groupRowIndex = resolveGroupRowIndexInRange(getBodyRowAtIndex, preflightRange)
      if (groupRowIndex != null) {
        const groupRow = getBodyRowAtIndex(groupRowIndex)
        // Copy is read-only and the app row presentation resolver provides
        // meaningful text for materialized group rows (labels and aggregates).
        // Keep mutating cut and placeholder-backed groups blocked.
        if (operation !== "copy" || isDataGridRowMissingOrPlaceholder(groupRow)) {
          options.setLastAction?.("Selected range includes group rows. Use leaf rows or server export.")
          return false
        }
      }
      const missingRowIndex = resolveMissingRowIndexInRange(getBodyRowAtIndex, preflightRange)
      if (missingRowIndex != null) {
        options.setLastAction?.(
          "Selected range includes unloaded rows. Load rows or use server export.",
        )
        return false
      }
    }
    const copied = await clipboardBridge.copySelection(trigger)
    if (!copied) {
      return false
    }
    const rawSourceRange = copyRangeHelpers.resolveCopyRange() ?? copiedSelectionRange.value
    const sourceRange = rawSourceRange ? normalizeClipboardRange(rawSourceRange) : null
    if (!sourceRange) {
      return false
    }
    pendingClipboardOperation.value = operation
    pendingClipboardRange.value = sourceRange
    pendingClipboardRanges.value = options.resolveSelectionRanges?.()
      .map(range => normalizeClipboardRange(range))
      .filter((range): range is DataGridCopyRange => range != null)
      ?? [sourceRange]
    if (pendingClipboardRanges.value.length === 0) {
      pendingClipboardRanges.value = [sourceRange]
    }
    return true
  }

  const copySelectedCells = async (trigger: "keyboard" | "context-menu" = "keyboard"): Promise<boolean> => {
    return stageClipboardOperation("copy", trigger)
  }

  const pasteSelectedCells = async (
    trigger: "keyboard" | "context-menu" = "keyboard",
    pasteOptions: DataGridAppPasteOptions = {},
  ): Promise<boolean> => {
    if (options.mode.value !== "base") {
      return false
    }
    const activeCoord = options.resolveCurrentCellCoord()
    if (!activeCoord) {
      return false
    }
    const pendingOperation = pendingClipboardOperation.value
    const rawPendingSourceRange = pendingClipboardRange.value ?? copiedSelectionRange.value
    const pendingSourceRange = rawPendingSourceRange ? normalizeClipboardRange(rawPendingSourceRange) : null
    const pasteMode = pasteOptions.mode ?? "default"
    const operationId = beginClipboardPasteOperation(trigger, pasteMode)
    if (operationId == null) {
      return false
    }
    let rejected = false
    let pasteResult = toClipboardPasteResult(createClipboardEditSummary())
    let hasAuthoritativePasteResult = customApplyClipboardEdits == null
    pasteCollectionCache = new Map()
    try {
      let matrix: string[][] = []

      if (pasteMode === "values" && pendingSourceRange) {
        matrix = options.buildPasteSpecialMatrixFromRange?.(pendingSourceRange, "values")
          ?? buildFillMatrixFromRange(pendingSourceRange)
      } else {
        const payload = await clipboardBridge.readClipboardPayload()
        if (!payload.trim()) {
          return false
        }
        matrix = clipboardBridge.parseClipboardMatrix(payload)
      }

      const matrixHeight = Math.max(1, matrix.length)
      const matrixWidth = Math.max(1, matrix[0]?.length ?? 1)
      const targetRanges = resolvePasteTargetRanges(activeCoord, matrixHeight, matrixWidth, pendingOperation)
      const normalizedTargetRange = targetRanges[0] ?? null
      if (!normalizedTargetRange) {
        return false
      }
      const selectionSnapshot = options.resolveSelectionSnapshot?.() ?? null
      const virtualTargetGuards = targetRanges.map(range => resolveDataGridVirtualSelectionOperationGuard(
        "paste",
        selectionSnapshot,
        normalizeClipboardRange,
        {
          range,
          capabilities: resolveServerClipboardCapabilities(),
          allowServerDelegation: typeof options.serverClipboardOperations?.paste === "function",
          blockedMessage: "Paste target includes unloaded rows. Load rows or use server operation.",
          serverUnavailableMessage: "Paste target requires a server operation. Server paste delegation is not configured.",
        },
      ))
      const virtualTargetGuard = virtualTargetGuards.find(guard => guard.blocked)
      if (virtualTargetGuard) {
        hasAuthoritativePasteResult = false
        options.setLastAction?.(virtualTargetGuard.message ?? "Paste target cannot be updated.")
        return false
      }
      if (virtualTargetGuards.some(guard => guard.mode === "server")) {
        hasAuthoritativePasteResult = false
        const delegate = options.serverClipboardOperations?.paste
        if (!delegate) {
          options.setLastAction?.("Paste target requires a server operation. Server paste delegation is not configured.")
          return false
        }
        const result = await delegate({
          trigger,
          mode: pasteMode,
          targetRanges,
          columns: resolveClipboardRangeColumnKeys(normalizedTargetRange, options.visibleColumns.value),
          matrix,
          pendingOperation,
          sourceRange: pendingSourceRange,
          selectionSnapshot,
        })
        if (!result.ok) {
          options.setLastAction?.(result.message ?? "Server paste operation failed.")
          return false
        }
        if (pendingOperation !== "none") {
          clearPendingClipboardOperation(false)
        }
        options.applySelectionRange(normalizedTargetRange)
        options.syncViewport()
        options.setLastAction?.(result.message ?? "Server pasted selected range")
        void trigger
        return true
      }
      if (hasAuthoritativePasteResult) {
        const pasteSummary = mergeClipboardEditSummaries(
          normalizeClipboardRanges(targetRanges).map(range => collectClipboardEdits(range, matrix).summary),
        )
        if (matrixHeight > 1 || matrixWidth > 1) {
          for (let sourceRow = 0; sourceRow < matrixHeight; sourceRow += 1) {
            for (let sourceColumn = 0; sourceColumn < matrixWidth; sourceColumn += 1) {
              const targetRow = activeCoord.rowIndex + sourceRow
              const targetColumn = activeCoord.columnIndex + sourceColumn
              if (targetRow >= options.totalRows.value || targetColumn >= options.visibleColumns.value.length) {
                pasteSummary.rejections.push({ source: { row: sourceRow, column: sourceColumn }, reason: "out-of-range" })
              }
            }
          }
        }
        pasteResult = toClipboardPasteResult(pasteSummary)
      }
      const groupTargetRange = targetRanges.find(range => resolveGroupRowIndexInRange(getBodyRowAtIndex, range) != null)
      if (groupTargetRange) {
        options.setLastAction?.(
          "Paste target includes group rows. Use leaf rows or server operation.",
        )
        return false
      }
      const missingTargetRange = targetRanges.find(range => resolveUnmaterializableTargetRowIndexInRange(range) != null)
      if (missingTargetRange) {
        options.setLastAction?.(
          "Paste target includes unloaded rows. Load rows or use server operation.",
        )
        return false
      }
      if (pendingOperation === "cut" && pendingSourceRange && resolveGroupRowIndexInRange(getBodyRowAtIndex, pendingSourceRange) != null) {
        options.setLastAction?.(
          "Cut source includes group rows. Use leaf rows or server operation.",
        )
        return false
      }
      if (pendingOperation === "cut" && pendingSourceRange && resolveMissingRowIndexInRange(getBodyRowAtIndex, pendingSourceRange) != null) {
        options.setLastAction?.(
          "Cut source includes unloaded rows. Load rows or use server operation.",
        )
        return false
      }
      if (pendingOperation === "cut" && pendingSourceRange && rangesEqual(pendingSourceRange, normalizedTargetRange)) {
        clearPendingClipboardOperation(false)
        void trigger
        return true
      }
      if (pendingOperation === "cut" && pendingSourceRange) {
        const beforeSnapshot = captureBeforeEditSnapshot([pendingSourceRange, normalizedTargetRange])
        const sourceClearCollection = collectClipboardEdits(pendingSourceRange, [[""]])
        const targetCollection = collectClipboardEdits(normalizedTargetRange, matrix)
        if (!customApplyClipboardEdits) {
          const updates = mergeClipboardUpdates([
            ...sourceClearCollection.updates,
            ...targetCollection.updates,
          ])
          if (updates.length === 0 || targetCollection.summary.appliedCells <= 0) {
            return false
          }
          await options.runtime.api.rows.applyEdits(updates, { source: "grid" })
        } else {
          const appliedRows = await applyClipboardEdits(normalizedTargetRange, matrix, { recordHistory: false })
          if (appliedRows <= 0) {
            return false
          }
          await applyClipboardEdits(pendingSourceRange, [[""]], { recordHistory: false })
        }
        const afterSnapshot = buildAfterEditSnapshot(beforeSnapshot, [
          ...sourceClearCollection.updates,
          ...targetCollection.updates,
        ])
        options.recordEditTransaction(beforeSnapshot, afterSnapshot)
        clearPendingClipboardOperation(false)
        options.applySelectionRange(normalizedTargetRange)
        options.syncViewport()
        options.setLastAction?.(formatClipboardEditSummary(targetCollection.summary))
        void trigger
        return true
      }
      const appliedRows = await applyClipboardEditsToRanges(targetRanges, matrix, { recordHistory: true })
      if (appliedRows <= 0) {
        return false
      }
      if (pendingOperation !== "none") {
        clearPendingClipboardOperation(false)
      }
      options.syncViewport()
      void trigger
      return true
    } catch (error) {
      rejected = true
      rejectClipboardPasteOperation(operationId, trigger, pasteMode, error)
      return false
    } finally {
      if (!rejected) {
        completeClipboardPasteOperation(operationId)
      }
      if (hasAuthoritativePasteResult) {
        options.onPasteResult?.(pasteResult)
      }
      pasteCollectionCache = null
    }
  }

  const cutSelectedCells = async (trigger: "keyboard" | "context-menu" = "keyboard"): Promise<boolean> => {
    return stageClipboardOperation("cut", trigger)
  }

  const isCellInPendingClipboardRange = (rowOffset: number, columnIndex: number): boolean => {
    if (options.mode.value !== "base" || pendingClipboardOperation.value === "none") {
      return false
    }
    if (pendingClipboardRanges.value.length === 0) {
      return false
    }
    const rowIndex = options.viewportRowStart.value + rowOffset
    return pendingClipboardRanges.value.some(range => (
      rowIndex >= range.startRow
      && rowIndex <= range.endRow
      && columnIndex >= range.startColumn
      && columnIndex <= range.endColumn
    ))
  }

  const isCellOnPendingClipboardEdge = (
    rowOffset: number,
    columnIndex: number,
    edge: DataGridAppPendingClipboardEdge,
  ): boolean => {
    if (!isCellInPendingClipboardRange(rowOffset, columnIndex)) {
      return false
    }
    const rowIndex = options.viewportRowStart.value + rowOffset
    return pendingClipboardRanges.value.some(range => {
      if (
        rowIndex < range.startRow
        || rowIndex > range.endRow
        || columnIndex < range.startColumn
        || columnIndex > range.endColumn
      ) {
        return false
      }
      if (edge === "top") {
        return rowIndex === range.startRow
      }
      if (edge === "right") {
        return columnIndex === range.endColumn
      }
      if (edge === "bottom") {
        return rowIndex === range.endRow
      }
      return columnIndex === range.startColumn
    })
  }

  return {
    pendingClipboardOperation,
    pendingClipboardRange,
    pendingClipboardRanges,
    clipboardPasteState,
    normalizeClipboardRange,
    applyClipboardEdits,
    rangesEqual,
    buildFillMatrixFromRange,
    clearPendingClipboardOperation,
    copySelectedCells,
    pasteSelectedCells,
    cutSelectedCells,
    clearRejectedClipboardPaste,
    isCellInPendingClipboardRange,
    isCellOnPendingClipboardEdge,
  }
}
