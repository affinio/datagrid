import { ref } from "vue"
import { describe, expect, it, vi } from "vitest"
import type { DataGridColumnSnapshot, DataGridRowNode, DataGridSelectionSnapshot } from "@affino/datagrid-core"
import { useDataGridAppIntentHistory } from "../useDataGridAppIntentHistory"
import {
  useDataGridAppClipboard,
  type DataGridAppServerClipboardOperations,
  type DataGridClipboardPasteResult,
} from "../useDataGridAppClipboard"

type DemoRow = {
  rowId: string
  a: string
  b: string
  c: string
}

const rowsForProjectionFixture: DemoRow[] = [
  { rowId: "r1", a: "A1", b: "B1", c: "C1" },
  { rowId: "r2", a: "A2", b: "B2", c: "C2" },
  { rowId: "r3", a: "A3", b: "B3", c: "C3" },
]

type DemoRowNode =
  | { rowId: string; kind: "leaf"; data: DemoRow }
  | { rowId: string; kind: "leaf"; data: DemoRow; __placeholder: true }
  | { rowId: string; kind: "group"; data?: Partial<DemoRow>; groupMeta: { groupKey: string } }
  | { rowId: string; kind: "group"; data?: Partial<DemoRow>; groupMeta: { groupKey: string }; __placeholder: true }

function createClipboardHarness(options: {
  readClipboardCell?: (row: DataGridRowNode<DemoRow>, columnKey: string) => string
  buildPasteSpecialMatrixFromRange?: (range: {
    startRow: number
    endRow: number
    startColumn: number
    endColumn: number
  }, mode: "values") => string[][]
  isCellEditable?: (row: { data: DemoRow; rowId: string }, rowIndex: number, columnKey: string, columnIndex: number) => boolean
  applyClipboardEdits?: (
    range: { startRow: number; endRow: number; startColumn: number; endColumn: number },
    matrix: string[][],
    options?: { recordHistory?: boolean; recordHistoryLabel?: string },
  ) => number | Promise<number>
  applyRowsEdits?: (updates: Array<{ rowId: string; data: Partial<DemoRow> }>) => void | Promise<void>
  resolveSelectionRanges?: () => ReadonlyArray<{
    startRow: number
    endRow: number
    startColumn: number
    endColumn: number
  }>
  selectionSnapshot?: DataGridSelectionSnapshot | null
  selectionRange?: { startRow: number; endRow: number; startColumn: number; endColumn: number }
  serverClipboardOperations?: DataGridAppServerClipboardOperations
  rowNodes?: readonly (DemoRowNode | null)[]
  visibleColumns?: readonly unknown[]
  resolveCellValue?: () => unknown
  getProjectionRevision?: () => number
  viewportRowStart?: number
  onPasteResult?: (result: DataGridClipboardPasteResult) => void
  recordEditTransaction?: (beforeSnapshot: DemoRow[], afterSnapshot?: DemoRow[], label?: string) => void
} = {}) {
  const rows = ref<DemoRow[]>([
    { rowId: "r1", a: "A1", b: "B1", c: "C1" },
    { rowId: "r2", a: "A2", b: "B2", c: "C2" },
    { rowId: "r3", a: "A3", b: "B3", c: "C3" },
  ])
  const selectionRange = ref(options.selectionRange ?? {
    startRow: 0,
    endRow: 1,
    startColumn: 0,
    endColumn: 1,
  })
  const currentCell = ref({ rowIndex: 0, columnIndex: 0 })
  const viewportRowStart = ref(options.viewportRowStart ?? 0)
  const lastAction = ref("")
  const applySelectionRange = vi.fn((range: { startRow: number; endRow: number; startColumn: number; endColumn: number }) => {
    selectionRange.value = range
  })
  const clearCellSelection = vi.fn()
  const rowNodes = options.rowNodes ?? rows.value.map(row => ({
    rowId: row.rowId,
    kind: "leaf" as const,
    data: row,
  }))

  const clipboard = useDataGridAppClipboard<DemoRow, DemoRow[]>({
    mode: ref("base"),
    runtime: {
      api: {
        rows: {
          get: (rowIndex: number) => {
            return rowNodes[rowIndex] ?? null
          },
          getSnapshot: () => ({ projection: { recomputeVersion: options.getProjectionRevision?.() ?? 1 } }),
          applyEdits: (updates: Array<{ rowId: string; data: Partial<DemoRow> }>) => {
            if (options.applyRowsEdits) {
              return options.applyRowsEdits(updates)
            }
            rows.value = rows.value.map(row => {
              const update = updates.find(candidate => candidate.rowId === row.rowId)
              return update ? { ...row, ...update.data } : row
            })
          },
        },
        ...(options.resolveCellValue ? { cells: { resolveValue: options.resolveCellValue } } : {}),
      },
    } as never,
    totalRows: ref(rows.value.length),
    visibleColumns: ref((options.visibleColumns ?? [
      { key: "a" },
      { key: "b" },
      { key: "c" },
    ]) as readonly DataGridColumnSnapshot[]),
    viewportRowStart,
    resolveSelectionRange: () => selectionRange.value,
    resolveSelectionRanges: options.resolveSelectionRanges,
    resolveSelectionSnapshot: () => options.selectionSnapshot ?? null,
    resolveCurrentCellCoord: () => currentCell.value,
    applySelectionRange,
    clearCellSelection,
    setLastAction: message => {
      lastAction.value = message
    },
    captureRowsSnapshot: () => rows.value.map(row => ({ ...row })),
    recordEditTransaction: options.recordEditTransaction ?? (() => undefined),
    readCell: (row, columnKey) => String((row.data as DemoRow)[columnKey as keyof DemoRow] ?? ""),
    readClipboardCell: options.readClipboardCell,
    buildPasteSpecialMatrixFromRange: options.buildPasteSpecialMatrixFromRange,
    isCellEditable: (row, rowIndex, columnKey, columnIndex) => {
      return options.isCellEditable?.(
        { data: row.data as DemoRow, rowId: String(row.rowId) },
        rowIndex,
        columnKey,
        columnIndex,
      ) ?? true
    },
    syncViewport: () => undefined,
    applyClipboardEdits: options.applyClipboardEdits,
    serverClipboardOperations: options.serverClipboardOperations,
    onPasteResult: options.onPasteResult,
  })

  return {
    clipboard,
    rows,
    selectionRange,
    currentCell,
    viewportRowStart,
    lastAction,
    applySelectionRange,
    clearCellSelection,
  }
}

function createVirtualClipboardSelectionSnapshot(options: {
  startRow: number
  endRow: number
  startColumn?: number
  endColumn?: number
  isFullyLoaded?: boolean
  missingIntervals?: readonly { startRow: number; endRow: number }[]
}): DataGridSelectionSnapshot {
  const startColumn = options.startColumn ?? 0
  const endColumn = options.endColumn ?? startColumn
  const loadedRows = options.isFullyLoaded === true
    ? Array.from({ length: options.endRow - options.startRow + 1 }, (_, index) => {
        const rowIndex = options.startRow + index
        return { rowIndex, rowId: `r${rowIndex + 1}` }
      })
    : [{ rowIndex: options.startRow, rowId: `r${options.startRow + 1}` }]
  return {
    activeRangeIndex: 0,
    activeCell: { rowIndex: options.startRow, colIndex: startColumn, rowId: `r${options.startRow + 1}` },
    ranges: [{
      startRow: options.startRow,
      endRow: options.endRow,
      startCol: startColumn,
      endCol: endColumn,
      startRowId: `r${options.startRow + 1}`,
      endRowId: `r${options.endRow + 1}`,
      anchor: { rowIndex: options.startRow, colIndex: startColumn, rowId: `r${options.startRow + 1}` },
      focus: { rowIndex: options.endRow, colIndex: endColumn, rowId: `r${options.endRow + 1}` },
      virtual: {
        anchorCell: { rowIndex: options.startRow, colIndex: startColumn, rowId: `r${options.startRow + 1}` },
        focusCell: { rowIndex: options.endRow, colIndex: endColumn, rowId: `r${options.endRow + 1}` },
        startRowIndex: options.startRow,
        endRowIndex: options.endRow,
        startColumnIndex: startColumn,
        endColumnIndex: endColumn,
        rowIds: loadedRows,
        coverage: {
          isFullyLoaded: options.isFullyLoaded === true,
          loadedRowCount: loadedRows.length,
          totalRowCount: options.endRow - options.startRow + 1,
          missingIntervals: options.missingIntervals ?? (options.isFullyLoaded === true ? [] : [{ startRow: options.startRow + 1, endRow: options.endRow }]),
          rowIds: loadedRows,
          scanLimited: false,
        },
        projectionStale: false,
        isVirtualSelection: true,
      },
    }],
  }
}

describe("useDataGridAppClipboard contract", () => {
  it("writes presentation columns through the resolver's row-patch target", async () => {
    const { clipboard, rows } = createClipboardHarness({
      visibleColumns: [{ key: "display", column: { key: "display", field: "a" } }],
      resolveCellValue: () => ({
        status: "available",
        rowId: "r1",
        columnKey: "display",
        sourceValue: "A1",
        computedValue: "A1",
        formattedValue: "A1",
        displayValue: "A1",
        value: "A1",
        writeTarget: { kind: "row-patch", key: "a" },
      }),
    })

    await expect(clipboard.applyClipboardEdits({
      startRow: 0, endRow: 0, startColumn: 0, endColumn: 0,
    }, [["Updated"]])).resolves.toBe(1)
    expect(rows.value[0]).toMatchObject({ a: "Updated" })
    expect(rows.value[0]).not.toHaveProperty("display")
  })

  it("clears positional selection when paste changes projection revision", async () => {
    let projectionRevision = 1
    const { clipboard, applySelectionRange, clearCellSelection } = createClipboardHarness({
      getProjectionRevision: () => projectionRevision,
      applyRowsEdits: () => { projectionRevision += 1 },
    })

    await expect(clipboard.applyClipboardEdits({
      startRow: 0, endRow: 0, startColumn: 0, endColumn: 0,
    }, [["Updated"]])).resolves.toBe(1)
    expect(clearCellSelection).toHaveBeenCalledTimes(1)
    expect(applySelectionRange).not.toHaveBeenCalled()
  })

  it("copies a fully loaded selection unchanged", async () => {
    const { clipboard, lastAction } = createClipboardHarness()

    const copied = await clipboard.copySelectedCells("keyboard")

    expect(copied).toBe(true)
    expect(lastAction.value).toBe(
      "Copied 2x2 cells (keyboard); system clipboard unavailable, using in-memory clipboard",
    )
  })

  it("keeps the pasted target range selected after paste", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const { clipboard, currentCell, applySelectionRange, clearCellSelection } = createClipboardHarness({
      onPasteResult: result => pasteResults.push(result),
    })

    await clipboard.copySelectedCells("keyboard")

    currentCell.value = { rowIndex: 1, columnIndex: 1 }
    const applied = await clipboard.pasteSelectedCells("keyboard")

    expect(applied).toBe(true)
    expect(applySelectionRange).toHaveBeenLastCalledWith({
      startRow: 1,
      endRow: 2,
      startColumn: 1,
      endColumn: 2,
    })
    expect(clearCellSelection).not.toHaveBeenCalled()
    expect(pasteResults).toHaveLength(1)
    expect(pasteResults[0]?.attemptedCount).toBe(
      pasteResults[0]!.appliedCount + pasteResults[0]!.unchangedCount + pasteResults[0]!.rejectedCount,
    )
    expect(pasteResults[0]?.status).toBe("success")
  })

  it("reports unchanged clipboard targets as a no-op", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const { clipboard } = createClipboardHarness({ onPasteResult: result => pasteResults.push(result) })
    await clipboard.copySelectedCells("keyboard")
    await clipboard.pasteSelectedCells("keyboard")
    expect(pasteResults).toEqual([{
      status: "no-op",
      attemptedCount: 4,
      appliedCount: 0,
      unchangedCount: 4,
      rejectedCount: 0,
      rejections: [],
    }])
  })

  it("reports mixed typed paste cells with stable identities and rejection reasons", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        readText: vi.fn<() => Promise<string>>().mockResolvedValue("not-a-number\tChanged"),
        writeText: vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined),
      },
    })
    const { clipboard, rows } = createClipboardHarness({
      visibleColumns: [
        { key: "a", column: { key: "a", field: "a", dataType: "number", capabilities: { editable: true } } },
        { key: "b", column: { key: "b", field: "b", capabilities: { editable: true } } },
      ],
      onPasteResult: result => pasteResults.push(result),
    })
    try {
      await expect(clipboard.pasteSelectedCells("keyboard")).resolves.toBe(true)
      expect(rows.value[0]).toMatchObject({ a: "A1", b: "Changed" })
      expect(pasteResults).toEqual([{
        status: "partial",
        attemptedCount: 2,
        appliedCount: 1,
        unchangedCount: 0,
        rejectedCount: 1,
        rejections: [{
          source: { row: 0, column: 0 },
          target: { rowId: "r1", columnKey: "a" },
          reason: "invalid-value",
        }],
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("classifies unchanged plus rejected cells as partial without applying mutations", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue("A1\tChanged") },
    })
    const { clipboard, rows } = createClipboardHarness({
      isCellEditable: (_row, rowIndex, columnKey) => !(rowIndex === 0 && columnKey === "b"),
      onPasteResult: result => pasteResults.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value[0]).toEqual({ rowId: "r1", a: "A1", b: "B1", c: "C1" })
      expect(pasteResults).toEqual([{
        status: "partial",
        attemptedCount: 2,
        appliedCount: 0,
        unchangedCount: 1,
        rejectedCount: 1,
        rejections: [{
          source: { row: 0, column: 1 },
          target: { rowId: "r1", columnKey: "b" },
          reason: "non-editable",
        }],
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("classifies an entirely rejected paste with stable target identities", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue("Changed A\tChanged B") },
    })
    const { clipboard, rows } = createClipboardHarness({
      isCellEditable: () => false,
      onPasteResult: result => pasteResults.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value[0]).toEqual({ rowId: "r1", a: "A1", b: "B1", c: "C1" })
      expect(pasteResults).toEqual([{
        status: "rejected",
        attemptedCount: 2,
        appliedCount: 0,
        unchangedCount: 0,
        rejectedCount: 2,
        rejections: [
          { source: { row: 0, column: 0 }, target: { rowId: "r1", columnKey: "a" }, reason: "non-editable" },
          { source: { row: 0, column: 1 }, target: { rowId: "r1", columnKey: "b" }, reason: "non-editable" },
        ],
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("reports clipped targets without fabricating target identities", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue("Changed C\tOutside") },
    })
    const { clipboard, currentCell, rows } = createClipboardHarness({ onPasteResult: result => pasteResults.push(result) })

    try {
      currentCell.value = { rowIndex: 0, columnIndex: 2 }
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value[0]).toEqual({ rowId: "r1", a: "A1", b: "B1", c: "Changed C" })
      expect(pasteResults).toEqual([{
        status: "partial",
        attemptedCount: 2,
        appliedCount: 1,
        unchangedCount: 0,
        rejectedCount: 1,
        rejections: [{
          source: { row: 0, column: 1 },
          reason: "out-of-range",
        }],
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("pads ragged clipboard rows with empty cells and counts the rectangular target matrix", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue("X\tY\nZ") },
    })
    const { clipboard, rows } = createClipboardHarness({
      visibleColumns: [{ key: "a" }, { key: "b" }],
      onPasteResult: result => pasteResults.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value.slice(0, 2)).toEqual([
        { rowId: "r1", a: "X", b: "Y", c: "C1" },
        { rowId: "r2", a: "Z", b: "", c: "C2" },
      ])
      expect(pasteResults).toEqual([{
        status: "success",
        attemptedCount: 4,
        appliedCount: 4,
        unchangedCount: 0,
        rejectedCount: 0,
        rejections: [],
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("reports unsupported write targets with stable target identity", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue("Changed") },
    })
    const { clipboard, rows } = createClipboardHarness({
      visibleColumns: [{ key: "display", column: { key: "display", valueGetter: () => "A1" } }],
      selectionRange: { startRow: 0, endRow: 0, startColumn: 0, endColumn: 0 },
      resolveCellValue: () => ({ status: "unavailable" }),
      onPasteResult: result => pasteResults.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value[0]).toEqual({ rowId: "r1", a: "A1", b: "B1", c: "C1" })
      expect(pasteResults).toEqual([{
        status: "rejected",
        attemptedCount: 1,
        appliedCount: 0,
        unchangedCount: 0,
        rejectedCount: 1,
        rejections: [{
          source: { row: 0, column: 0 },
          target: { rowId: "r1", columnKey: "display" },
          reason: "unsupported",
        }],
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it.each([
    { view: "sorted", targetRowId: "r3", rowNodes: [2, 0, 1] },
    { view: "filtered", targetRowId: "r2", rowNodes: [1, 2] },
  ])("keeps rejected paste identities stable after $view projection", async ({ targetRowId, rowNodes }) => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue("not-a-number") },
    })
    const { clipboard, rows } = createClipboardHarness({
      visibleColumns: [{ key: "a", column: { key: "a", dataType: "number" } }],
      selectionRange: { startRow: 0, endRow: 0, startColumn: 0, endColumn: 0 },
      rowNodes: rowNodes.map(index => {
        const row = rowsForProjectionFixture[index]!
        return { rowId: row.rowId, kind: "leaf" as const, data: row }
      }),
      onPasteResult: result => pasteResults.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value).toEqual(rowsForProjectionFixture)
      expect(pasteResults[0]?.rejections).toEqual([{
        source: { row: 0, column: 0 },
        target: { rowId: targetRowId, columnKey: "a" },
        reason: "invalid-value",
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("emits one zero-count no-op result for empty native clipboard input", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        readText: vi.fn<() => Promise<string>>().mockResolvedValue(""),
        writeText: vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined),
      },
    })
    const { clipboard } = createClipboardHarness({ onPasteResult: result => pasteResults.push(result) })

    try {
      await expect(clipboard.pasteSelectedCells("keyboard")).resolves.toBe(false)
      expect(pasteResults).toEqual([{
        status: "no-op",
        attemptedCount: 0,
        appliedCount: 0,
        unchangedCount: 0,
        rejectedCount: 0,
        rejections: [],
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it.each([
    { kind: "unchanged" as const, payload: "A1", column: { key: "a" }, status: "no-op" as const },
    { kind: "rejected" as const, payload: "not-a-number", column: { key: "a", column: { key: "a", dataType: "number" } }, status: "rejected" as const },
  ])("does not record history for $kind clipboard operations", async ({ payload, column, status }) => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const recordEditTransaction = vi.fn()
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue(payload) },
    })
    const { clipboard, rows } = createClipboardHarness({
      visibleColumns: [column],
      recordEditTransaction,
      selectionRange: { startRow: 0, endRow: 0, startColumn: 0, endColumn: 0 },
      onPasteResult: result => pasteResults.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      if (status === "rejected") expect(recordEditTransaction).not.toHaveBeenCalled()
      expect(rows.value[0]).toEqual({ rowId: "r1", a: "A1", b: "B1", c: "C1" })
      expect(pasteResults[0]?.status).toBe(status)
      expect(pasteResults[0]?.attemptedCount).toBe(1)
      expect(pasteResults[0]?.attemptedCount).toBe(
        pasteResults[0]!.appliedCount + pasteResults[0]!.unchangedCount + pasteResults[0]!.rejectedCount,
      )
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("records a single edit transaction for cut-paste", async () => {
    const rows = ref<DemoRow[]>([
      { rowId: "r1", a: "A1", b: "B1", c: "C1" },
      { rowId: "r2", a: "A2", b: "B2", c: "C2" },
    ])
    const selectionRange = ref({
      startRow: 0,
      endRow: 0,
      startColumn: 0,
      endColumn: 0,
    })
    const currentCell = ref({ rowIndex: 1, columnIndex: 1 })
    const recordEditTransaction = vi.fn()

    const clipboard = useDataGridAppClipboard<DemoRow, DemoRow[]>({
      mode: ref("base"),
      runtime: {
        api: {
          rows: {
            get: (rowIndex: number) => {
              const row = rows.value[rowIndex]
              return row ? { rowId: row.rowId, kind: "leaf", data: row } : null
            },
            applyEdits: (updates: Array<{ rowId: string; data: Partial<DemoRow> }>) => {
              rows.value = rows.value.map(row => {
                const update = updates.find(candidate => candidate.rowId === row.rowId)
                return update ? { ...row, ...update.data } : row
              })
            },
          },
        },
      } as never,
      totalRows: ref(rows.value.length),
      visibleColumns: ref([
        { key: "a" },
        { key: "b" },
        { key: "c" },
      ] as never),
      viewportRowStart: ref(0),
      resolveSelectionRange: () => selectionRange.value,
      resolveCurrentCellCoord: () => currentCell.value,
      applySelectionRange: range => {
        selectionRange.value = range
      },
      clearCellSelection: () => undefined,
      captureRowsSnapshot: () => rows.value.map(row => ({ ...row })),
      recordEditTransaction,
      readCell: (row, columnKey) => String((row.data as DemoRow)[columnKey as keyof DemoRow] ?? ""),
      isCellEditable: () => true,
      syncViewport: () => undefined,
    })

    await clipboard.cutSelectedCells("keyboard")
    await clipboard.pasteSelectedCells("keyboard")

    expect(recordEditTransaction).toHaveBeenCalledTimes(1)
    expect(rows.value).toEqual([
      { rowId: "r1", a: "", b: "B1", c: "C1" },
      { rowId: "r2", a: "A2", b: "A1", c: "C2" },
    ])
  })

  it("does not clear cut source when the combined local cut-paste commit fails", async () => {
    const { clipboard, currentCell, rows, lastAction } = createClipboardHarness({
      applyRowsEdits: () => {
        throw new Error("row model failed")
      },
    })

    await clipboard.cutSelectedCells("keyboard")
    currentCell.value = { rowIndex: 1, columnIndex: 1 }

    await expect(clipboard.pasteSelectedCells("keyboard")).resolves.toBe(false)

    expect(rows.value).toEqual([
      { rowId: "r1", a: "A1", b: "B1", c: "C1" },
      { rowId: "r2", a: "A2", b: "B2", c: "C2" },
      { rowId: "r3", a: "A3", b: "B3", c: "C3" },
    ])
    expect(clipboard.clipboardPasteState.value).toMatchObject({
      status: "rejected",
      message: "row model failed",
    })
    expect(lastAction.value).toBe("Paste failed: row model failed")
  })

  it("replays cut-paste as one deterministic transaction through undo and redo", async () => {
    const rows = ref<DemoRow[]>([
      { rowId: "r1", a: "S1", b: "S2", c: "S3" },
      { rowId: "r2", a: "T1", b: "T2", c: "T3" },
    ])
    const selectionRange = ref({
      startRow: 0,
      endRow: 0,
      startColumn: 0,
      endColumn: 1,
    })
    const currentCell = ref({ rowIndex: 1, columnIndex: 0 })
    const captureRowsSnapshot = () => ({
      kind: "full" as const,
      rows: rows.value.map(row => ({
        rowId: row.rowId,
        row: { ...row },
      })),
    })
    const captureRowsSnapshotForRowIds = (rowIds: readonly (string | number)[]) => ({
      kind: "partial" as const,
      rows: rows.value
        .filter(row => rowIds.includes(row.rowId))
        .map(row => ({
          rowId: row.rowId,
          row: { ...row },
        })),
    })
    const history = useDataGridAppIntentHistory<DemoRow>({
      runtime: {
        api: {
          rows: {
            getCount: () => rows.value.length,
            get: (rowIndex: number) => {
              const row = rows.value[rowIndex]
              return row ? { rowId: row.rowId, kind: "leaf", data: row } : null
            },
            applyEdits: (updates: Array<{ rowId: string | number; data: Partial<DemoRow> }>) => {
              rows.value = rows.value.map(row => {
                const update = updates.find(candidate => candidate.rowId === row.rowId)
                return update ? { ...row, ...update.data } : row
              })
            },
          },
        },
        getBodyRowAtIndex: (rowIndex: number) => {
          const row = rows.value[rowIndex]
          return row ? { rowId: row.rowId, kind: "leaf", data: row } : null
        },
        resolveBodyRowIndexById: (rowId: string | number) => rows.value.findIndex(row => row.rowId === rowId),
      } as never,
      cloneRowData: row => ({ ...row }),
      syncViewport: vi.fn(),
    })

    const clipboard = useDataGridAppClipboard<DemoRow, {
      kind: "full" | "partial"
      rows: Array<{ rowId: string | number; row: DemoRow }>
    }>({
      mode: ref("base"),
      runtime: {
        api: {
          rows: {
            getCount: () => rows.value.length,
            get: (rowIndex: number) => {
              const row = rows.value[rowIndex]
              return row ? { rowId: row.rowId, kind: "leaf", data: row } : null
            },
            applyEdits: (updates: Array<{ rowId: string | number; data: Partial<DemoRow> }>) => {
              rows.value = rows.value.map(row => {
                const update = updates.find(candidate => candidate.rowId === row.rowId)
                return update ? { ...row, ...update.data } : row
              })
            },
          },
        },
      } as never,
      totalRows: ref(rows.value.length),
      visibleColumns: ref([
        { key: "a" },
        { key: "b" },
        { key: "c" },
      ] as never),
      viewportRowStart: ref(0),
      resolveSelectionRange: () => selectionRange.value,
      resolveCurrentCellCoord: () => currentCell.value,
      applySelectionRange: range => {
        selectionRange.value = range
      },
      clearCellSelection: () => undefined,
      captureRowsSnapshot,
      captureRowsSnapshotForRowIds,
      recordEditTransaction: (beforeSnapshot, afterSnapshotOverride, label) => {
        return history.recordIntentTransaction(
          {
            intent: "paste",
            label: label ?? "Cut paste",
          },
          beforeSnapshot,
          afterSnapshotOverride,
        )
      },
      readCell: (row, columnKey) => String((row.data as DemoRow)[columnKey as keyof DemoRow] ?? ""),
      isCellEditable: () => true,
      syncViewport: () => undefined,
    })

    await clipboard.cutSelectedCells("keyboard")
    const applied = await clipboard.pasteSelectedCells("keyboard")

    expect(applied).toBe(true)
    for (let attempt = 0; attempt < 5 && !history.canUndo.value; attempt += 1) {
      await new Promise<void>(resolve => setTimeout(resolve, 0))
    }
    expect(history.canUndo.value).toBe(true)
    expect(rows.value).toEqual([
      { rowId: "r1", a: "", b: "", c: "S3" },
      { rowId: "r2", a: "S1", b: "S2", c: "T3" },
    ])

    await history.runHistoryAction("undo")
    expect(rows.value).toEqual([
      { rowId: "r1", a: "S1", b: "S2", c: "S3" },
      { rowId: "r2", a: "T1", b: "T2", c: "T3" },
    ])

    await history.runHistoryAction("redo")
    expect(rows.value).toEqual([
      { rowId: "r1", a: "", b: "", c: "S3" },
      { rowId: "r2", a: "S1", b: "S2", c: "T3" },
    ])
  })

  it.each([
    {
      kind: "fully applied",
      payload: "after\t8",
      expectedB: 8,
      status: "success" as const,
      appliedCount: 2,
      rejectedCount: 0,
      rejections: [],
    },
    {
      kind: "partially applied",
      payload: "after\tnot-a-number",
      expectedB: "7",
      status: "partial" as const,
      appliedCount: 1,
      rejectedCount: 1,
      rejections: [{
        source: { row: 0, column: 1 },
        target: { rowId: "r1", columnKey: "b" },
        reason: "invalid-value" as const,
      }],
    },
  ])("records ordinary $kind paste as one history entry with exact undo and redo", async ({
    payload,
    expectedB,
    status,
    appliedCount,
    rejectedCount,
    rejections,
  }) => {
    const rows = ref<DemoRow[]>([{ rowId: "r1", a: "before", b: "7", c: "keep" }])
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue(payload) },
    })
    const range = { startRow: 0, endRow: 0, startColumn: 0, endColumn: 1 }
    const captureSnapshot = () => ({
      kind: "full" as const,
      rows: rows.value.map(row => ({ rowId: row.rowId, row: { ...row } })),
    })
    const captureSnapshotForIds = (rowIds: readonly (string | number)[]) => ({
      kind: "partial" as const,
      rows: rows.value.filter(row => rowIds.includes(row.rowId))
        .map(row => ({ rowId: row.rowId, row: { ...row } })),
    })
    const runtime = {
      api: {
        rows: {
          getCount: () => rows.value.length,
          get: (index: number) => {
            const row = rows.value[index]
            return row ? { rowId: row.rowId, kind: "leaf", data: row } : null
          },
          applyEdits: (updates: Array<{ rowId: string | number; data: Partial<DemoRow> }>) => {
            rows.value = rows.value.map(row => {
              const update = updates.find(item => item.rowId === row.rowId)
              return update ? { ...row, ...update.data } : row
            })
          },
        },
      },
      getBodyRowAtIndex: (index: number) => {
        const row = rows.value[index]
        return row ? { rowId: row.rowId, kind: "leaf", data: row } : null
      },
      resolveBodyRowIndexById: (rowId: string | number) => rows.value.findIndex(row => row.rowId === rowId),
    }
    const history = useDataGridAppIntentHistory<DemoRow>({
      runtime: runtime as never,
      cloneRowData: row => ({ ...row }),
      syncViewport: vi.fn(),
    })
    const results: DataGridClipboardPasteResult[] = []
    const clipboard = useDataGridAppClipboard<DemoRow, {
      kind: "full" | "partial"
      rows: Array<{ rowId: string | number; row: DemoRow }>
    }>({
      mode: ref("base"),
      runtime: runtime as never,
      totalRows: ref(1),
      visibleColumns: ref([
        { key: "a" },
        { key: "b", column: { key: "b", dataType: "number" } },
      ] as never),
      viewportRowStart: ref(0),
      resolveSelectionRange: () => range,
      resolveCurrentCellCoord: () => ({ rowIndex: 0, columnIndex: 0 }),
      applySelectionRange: () => undefined,
      clearCellSelection: () => undefined,
      captureRowsSnapshot: captureSnapshot,
      captureRowsSnapshotForRowIds: captureSnapshotForIds,
      recordEditTransaction: (before, after, label) => history.recordIntentTransaction(
        { intent: "paste", label: label ?? "Paste" }, before, after,
      ),
      readCell: (row, columnKey) => String((row.data as DemoRow)[columnKey as keyof DemoRow] ?? ""),
      isCellEditable: () => true,
      syncViewport: () => undefined,
      onPasteResult: result => results.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value).toEqual([{ rowId: "r1", a: "after", b: expectedB, c: "keep" }])
      expect(results[0]).toMatchObject({ status, attemptedCount: 2, appliedCount, rejectedCount })
      expect(results[0]?.rejections).toEqual(rejections)
      for (let attempt = 0; attempt < 5 && !history.canUndo.value; attempt += 1) {
        await new Promise<void>(resolve => setTimeout(resolve, 0))
      }
      expect(history.canUndo.value).toBe(true)
      await history.runHistoryAction("undo")
      expect(rows.value).toEqual([{ rowId: "r1", a: "before", b: "7", c: "keep" }])
      await history.runHistoryAction("redo")
      expect(rows.value).toEqual([{ rowId: "r1", a: "after", b: expectedB, c: "keep" }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("captures history only for affected row ids during paste", async () => {
    const rows = ref<DemoRow[]>([
      { rowId: "r1", a: "A1", b: "B1", c: "C1" },
      { rowId: "r2", a: "A2", b: "B2", c: "C2" },
      { rowId: "r3", a: "A3", b: "B3", c: "C3" },
    ])
    const captureRowsSnapshot = vi.fn(() => ({
      kind: "full" as const,
      rows: rows.value.map(row => ({ rowId: row.rowId, row: { ...row } })),
    }))
    const captureRowsSnapshotForRowIds = vi.fn((rowIds: readonly (string | number)[]) => ({
      kind: "partial" as const,
      rows: rows.value
        .filter(row => rowIds.includes(row.rowId))
        .map(row => ({ rowId: row.rowId, row: { ...row } })),
    }))

    const clipboard = useDataGridAppClipboard<DemoRow, {
      kind: "full" | "partial"
      rows: Array<{ rowId: string | number; row: DemoRow }>
    }>({
      mode: ref("base"),
      runtime: {
        api: {
          rows: {
            get: (rowIndex: number) => {
              const row = rows.value[rowIndex]
              return row ? { rowId: row.rowId, kind: "leaf", data: row } : null
            },
            applyEdits: (updates: Array<{ rowId: string; data: Partial<DemoRow> }>) => {
              rows.value = rows.value.map(row => {
                const update = updates.find(candidate => candidate.rowId === row.rowId)
                return update ? { ...row, ...update.data } : row
              })
            },
          },
        },
      } as never,
      totalRows: ref(rows.value.length),
      visibleColumns: ref([
        { key: "a" },
        { key: "b" },
        { key: "c" },
      ] as never),
      viewportRowStart: ref(0),
      resolveSelectionRange: () => null,
      resolveCurrentCellCoord: () => ({ rowIndex: 1, columnIndex: 0 }),
      applySelectionRange: () => undefined,
      clearCellSelection: () => undefined,
      captureRowsSnapshot,
      captureRowsSnapshotForRowIds,
      recordEditTransaction: () => undefined,
      readCell: (row, columnKey) => String((row.data as DemoRow)[columnKey as keyof DemoRow] ?? ""),
      isCellEditable: () => true,
      syncViewport: () => undefined,
    })

    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined),
        readText: vi.fn<() => Promise<string>>().mockResolvedValue("X\tY"),
      },
    })

    try {
      const applied = await clipboard.pasteSelectedCells("keyboard")

      expect(applied).toBe(true)
      expect(captureRowsSnapshotForRowIds).toHaveBeenCalledWith(["r2"])
      expect(captureRowsSnapshot).not.toHaveBeenCalled()
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: originalClipboard,
      })
    }
  })

  it("does not record history for unchanged clipboard targets", async () => {
    const rows = ref<DemoRow[]>([
      { rowId: "r1", a: "A1", b: "B1", c: "C1" },
      { rowId: "r2", a: "A2", b: "B2", c: "C2" },
      { rowId: "r3", a: "A3", b: "B3", c: "C3" },
    ])
    const captureRowsSnapshot = vi.fn(() => ({
      kind: "full" as const,
      rows: rows.value.map(row => ({ rowId: row.rowId, row: { ...row } })),
    }))
    const captureRowsSnapshotForRowIds = vi.fn((rowIds: readonly (string | number)[]) => ({
      kind: "partial" as const,
      rows: rows.value
        .filter(row => rowIds.includes(row.rowId))
        .map(row => ({ rowId: row.rowId, row: { ...row } })),
    }))
    const recordEditTransaction = vi.fn()

    const clipboard = useDataGridAppClipboard<DemoRow, {
      kind: "full" | "partial"
      rows: Array<{ rowId: string | number; row: DemoRow }>
    }>({
      mode: ref("base"),
      runtime: {
        api: {
          rows: {
            get: (rowIndex: number) => {
              const row = rows.value[rowIndex]
              return row ? { rowId: row.rowId, kind: "leaf", data: row } : null
            },
            applyEdits: (updates: Array<{ rowId: string; data: Partial<DemoRow> }>) => {
              rows.value = rows.value.map(row => {
                const update = updates.find(candidate => candidate.rowId === row.rowId)
                return update ? { ...row, ...update.data } : row
              })
            },
          },
        },
      } as never,
      totalRows: ref(rows.value.length),
      visibleColumns: ref([
        { key: "a" },
        { key: "b" },
        { key: "c" },
      ] as never),
      viewportRowStart: ref(0),
      resolveSelectionRange: () => ({
        startRow: 0,
        endRow: 1,
        startColumn: 0,
        endColumn: 1,
      }),
      resolveCurrentCellCoord: () => ({ rowIndex: 0, columnIndex: 0 }),
      applySelectionRange: () => undefined,
      clearCellSelection: () => undefined,
      captureRowsSnapshot,
      captureRowsSnapshotForRowIds,
      recordEditTransaction,
      readCell: (row, columnKey) => String((row.data as DemoRow)[columnKey as keyof DemoRow] ?? ""),
      isCellEditable: () => true,
      syncViewport: () => undefined,
    })

    await clipboard.applyClipboardEdits(
      {
        startRow: 0,
        endRow: 1,
        startColumn: 0,
        endColumn: 1,
      },
      [
        ["A1", "B1"],
        ["A2", "B2"],
      ],
    )

    expect(recordEditTransaction).not.toHaveBeenCalled()
  })

  it("tracks pending clipboard visuals for each committed selection range", async () => {
    const { clipboard } = createClipboardHarness({
      resolveSelectionRanges: () => [
        { startRow: 0, endRow: 0, startColumn: 0, endColumn: 0 },
        { startRow: 1, endRow: 1, startColumn: 2, endColumn: 2 },
      ],
    })

    await clipboard.copySelectedCells("keyboard")

    expect(clipboard.isCellInPendingClipboardRange(0, 0)).toBe(true)
    expect(clipboard.isCellInPendingClipboardRange(1, 2)).toBe(true)
    expect(clipboard.isCellInPendingClipboardRange(0, 1)).toBe(false)
  })

  it("keeps pending clipboard ranges stable across viewport remount offsets", async () => {
    const { clipboard, selectionRange, viewportRowStart } = createClipboardHarness()
    selectionRange.value = {
      startRow: 1,
      endRow: 2,
      startColumn: 1,
      endColumn: 1,
    }

    await clipboard.copySelectedCells("keyboard")

    expect(clipboard.isCellInPendingClipboardRange(1, 1)).toBe(true)
    viewportRowStart.value = 1
    expect(clipboard.isCellInPendingClipboardRange(0, 1)).toBe(true)
    expect(clipboard.isCellOnPendingClipboardEdge(0, 1, "top")).toBe(true)
    viewportRowStart.value = 2
    expect(clipboard.isCellInPendingClipboardRange(0, 1)).toBe(true)
    expect(clipboard.isCellOnPendingClipboardEdge(0, 1, "bottom")).toBe(true)
  })

  it("pastes a copied scalar into every committed selection range", async () => {
    const committedSelectionRanges = ref<ReadonlyArray<{
      startRow: number
      endRow: number
      startColumn: number
      endColumn: number
    }>>([
      { startRow: 0, endRow: 0, startColumn: 0, endColumn: 0 },
    ])
    const { clipboard, rows, selectionRange, currentCell, applySelectionRange } = createClipboardHarness({
      resolveSelectionRanges: () => committedSelectionRanges.value,
    })

    selectionRange.value = { startRow: 0, endRow: 0, startColumn: 0, endColumn: 0 }
    await clipboard.copySelectedCells("keyboard")

    committedSelectionRanges.value = [
      { startRow: 1, endRow: 1, startColumn: 1, endColumn: 1 },
      { startRow: 2, endRow: 2, startColumn: 2, endColumn: 2 },
    ]
    selectionRange.value = { startRow: 2, endRow: 2, startColumn: 2, endColumn: 2 }
    currentCell.value = { rowIndex: 2, columnIndex: 2 }

    const applied = await clipboard.pasteSelectedCells("keyboard")

    expect(applied).toBe(true)
    expect(rows.value[1]).toMatchObject({ b: "A1" })
    expect(rows.value[2]).toMatchObject({ c: "A1" })
    expect(applySelectionRange).not.toHaveBeenCalled()
  })

  it("exposes pending paste state and blocks duplicate async paste", async () => {
    let resolveApply: (value: number) => void = () => undefined
    const applyClipboardEdits = vi.fn(() => new Promise<number>(resolve => {
      resolveApply = resolve
    }))
    const { clipboard, currentCell, lastAction } = createClipboardHarness({
      applyClipboardEdits,
    })

    await clipboard.copySelectedCells("keyboard")
    currentCell.value = { rowIndex: 1, columnIndex: 1 }

    const pastePromise = clipboard.pasteSelectedCells("keyboard")
    await Promise.resolve()

    expect(clipboard.clipboardPasteState.value).toMatchObject({
      status: "pending",
      trigger: "keyboard",
      mode: "default",
    })
    await expect(clipboard.pasteSelectedCells("keyboard")).resolves.toBe(false)
    expect(lastAction.value).toBe("Paste already in progress")

    resolveApply(1)
    await expect(pastePromise).resolves.toBe(true)
    expect(clipboard.clipboardPasteState.value).toMatchObject({
      status: "idle",
      operationId: null,
    })
  })

  it("surfaces rejected async paste state without throwing", async () => {
    const applyClipboardEdits = vi.fn(async () => {
      throw new Error("server rejected paste")
    })
    const { clipboard, currentCell, lastAction } = createClipboardHarness({
      applyClipboardEdits,
    })

    await clipboard.copySelectedCells("keyboard")
    currentCell.value = { rowIndex: 1, columnIndex: 1 }

    await expect(clipboard.pasteSelectedCells("context-menu")).resolves.toBe(false)
    expect(clipboard.clipboardPasteState.value).toMatchObject({
      status: "rejected",
      trigger: "context-menu",
      mode: "default",
      message: "server rejected paste",
    })
    expect(lastAction.value).toBe("Paste failed: server rejected paste")
    expect(clipboard.clearRejectedClipboardPaste()).toBe(true)
    expect(clipboard.clipboardPasteState.value).toMatchObject({ status: "idle" })
  })

  it("writes to and reads from the system clipboard when available", async () => {
    const { clipboard, currentCell, rows } = createClipboardHarness()
    const writeText = vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined)
    const readText = vi.fn<() => Promise<string>>().mockResolvedValue("X\tY")
    const clipboardApi = {
      writeText,
      readText,
    }
    const originalClipboard = navigator.clipboard

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: clipboardApi,
    })

    try {
      await clipboard.copySelectedCells("keyboard")

      expect(writeText).toHaveBeenCalledWith("A1\tB1\nA2\tB2")

      currentCell.value = { rowIndex: 2, columnIndex: 0 }
      const applied = await clipboard.pasteSelectedCells("keyboard")

      expect(applied).toBe(true)
      expect(readText).toHaveBeenCalledTimes(1)
      expect(rows.value[2]).toMatchObject({ a: "X", b: "Y" })
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: originalClipboard,
      })
    }
  })

  it("uses the clipboard-specific cell serializer when provided", async () => {
    const { clipboard } = createClipboardHarness({
      readClipboardCell: (_row, columnKey) => {
        if (columnKey === "a") {
          return "=[price]@row"
        }
        if (columnKey === "b") {
          return "=SUM([qty]@row, [price]@row)"
        }
        return ""
      },
    })
    const writeText = vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined)
    const originalClipboard = navigator.clipboard

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText,
        readText: vi.fn<() => Promise<string>>().mockResolvedValue(""),
      },
    })

    try {
      await clipboard.copySelectedCells("keyboard")

      expect(writeText).toHaveBeenCalledWith(
        "=[price]@row\t=SUM([qty]@row, [price]@row)\n=[price]@row\t=SUM([qty]@row, [price]@row)",
      )
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: originalClipboard,
      })
    }
  })

  it("uses the internal paste-special matrix when pasting values from a copied range", async () => {
    const { clipboard, currentCell, rows } = createClipboardHarness({
      readClipboardCell: (_row, columnKey) => columnKey === "a" ? "=A()" : "=B()",
      buildPasteSpecialMatrixFromRange: (_range, mode) => {
        expect(mode).toBe("values")
        return [["11", "22"], ["33", "44"]]
      },
    })
    const writeText = vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined)
    const readText = vi.fn<() => Promise<string>>().mockResolvedValue("=A()\t=B()")
    const originalClipboard = navigator.clipboard

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText,
        readText,
      },
    })

    try {
      await clipboard.copySelectedCells("keyboard")

      currentCell.value = { rowIndex: 1, columnIndex: 1 }
      const applied = await clipboard.pasteSelectedCells("keyboard", { mode: "values" })

      expect(applied).toBe(true)
      expect(readText).not.toHaveBeenCalled()
      expect(rows.value[1]).toMatchObject({ b: "11", c: "22" })
      expect(rows.value[2]).toMatchObject({ b: "33", c: "44" })
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: originalClipboard,
      })
    }
  })

  it("reports blocked cells when applying clipboard edits", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue("X\tY") },
    })
    const { clipboard, rows, lastAction } = createClipboardHarness({
      isCellEditable: (_row, rowIndex, columnKey) => !(rowIndex === 0 && columnKey === "b"),
      onPasteResult: result => pasteResults.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value[0]).toEqual({ rowId: "r1", a: "X", b: "B1", c: "C1" })
      expect(lastAction.value).toBe("Pasted 1/2 cells; 1 blocked")
      expect(pasteResults).toEqual([{
        status: "partial",
        attemptedCount: 2,
        appliedCount: 1,
        unchangedCount: 0,
        rejectedCount: 1,
        rejections: [{
          source: { row: 0, column: 1 },
          target: { rowId: "r1", columnKey: "b" },
          reason: "non-editable",
        }],
      }])
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("reports invalid typed paste drafts without mutating the target cell", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const originalClipboard = navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText: vi.fn<() => Promise<string>>().mockResolvedValue("X\tnot-a-number") },
    })
    const { clipboard, rows, lastAction } = createClipboardHarness({
      visibleColumns: [
        { key: "a" },
        { key: "b", column: { key: "b", dataType: "number" } },
        { key: "c" },
      ],
      onPasteResult: result => pasteResults.push(result),
    })

    try {
      await clipboard.pasteSelectedCells("keyboard")
      expect(rows.value[0]).toEqual({ rowId: "r1", a: "X", b: "B1", c: "C1" })
      expect(lastAction.value).toBe("Pasted 1/2 cells; 1 invalid")
      expect(pasteResults[0]).toMatchObject({
        status: "partial",
        attemptedCount: 2,
        appliedCount: 1,
        unchangedCount: 0,
        rejectedCount: 1,
        rejections: [{
          source: { row: 0, column: 1 },
          target: { rowId: "r1", columnKey: "b" },
          reason: "invalid-value",
        }],
      })
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard })
    }
  })

  it("validates typed clipboard drafts across currency, percent, and select cells", async () => {
    const { clipboard, rows, lastAction } = createClipboardHarness({
      visibleColumns: [
        { key: "a", column: { key: "a", cellType: "currency" } },
        { key: "b", column: { key: "b", cellType: "percent" } },
        {
          key: "c",
          column: {
            key: "c",
            cellType: "select",
            presentation: {
              options: [
                { value: "approved", label: "Approved" },
                { value: "rejected", label: "Rejected" },
              ],
            },
          },
        },
      ],
    })

    const applied = await clipboard.applyClipboardEdits({
      startRow: 0,
      endRow: 0,
      startColumn: 0,
      endColumn: 2,
    }, [["$1,234.50", "25%", "Approved"]])

    expect(applied).toBe(1)
    expect(rows.value[0] as unknown as Record<string, unknown>).toMatchObject({
      a: 1234.5,
      b: 0.25,
      c: "approved",
    })
    expect(lastAction.value).toBe("Pasted 3/3 cells")
  })

  it("blocks invalid date, datetime, and select clipboard drafts", async () => {
    const { clipboard, rows, lastAction } = createClipboardHarness({
      visibleColumns: [
        { key: "a", column: { key: "a", cellType: "date" } },
        { key: "b", column: { key: "b", cellType: "datetime" } },
        {
          key: "c",
          column: {
            key: "c",
            cellType: "select",
            presentation: { options: ["Open", "Closed"] },
          },
        },
      ],
    })

    const applied = await clipboard.applyClipboardEdits({
      startRow: 0,
      endRow: 0,
      startColumn: 0,
      endColumn: 2,
    }, [["not-a-date", "still-not-a-date", "Archived"]])

    expect(applied).toBe(0)
    expect(rows.value[0]).toEqual({ rowId: "r1", a: "A1", b: "B1", c: "C1" })
    expect(lastAction.value).toBe("Paste skipped: 3 invalid")
  })

  it("keeps formula clipboard drafts as basic text and allows empty typed clears", async () => {
    const { clipboard, rows, lastAction } = createClipboardHarness({
      visibleColumns: [
        { key: "a", column: { key: "a", cellType: "number" } },
        { key: "b", column: { key: "b", cellType: "date" } },
        { key: "c", column: { key: "c", cellType: "formula" } },
      ],
    })

    const applied = await clipboard.applyClipboardEdits({
      startRow: 0,
      endRow: 0,
      startColumn: 0,
      endColumn: 2,
    }, [["", "", "=A1+B1"]])

    expect(applied).toBe(1)
    expect(rows.value[0]).toEqual({ rowId: "r1", a: "", b: "", c: "=A1+B1" })
    expect(lastAction.value).toBe("Pasted 3/3 cells")
  })

  it("blocks copy when a selected row is missing from the loaded cache", async () => {
    const { clipboard, lastAction } = createClipboardHarness({
      rowNodes: [
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        null,
        { rowId: "r3", kind: "leaf", data: { rowId: "r3", a: "A3", b: "B3", c: "C3" } },
      ],
    })

    const copied = await clipboard.copySelectedCells("keyboard")

    expect(copied).toBe(false)
    expect(lastAction.value).toBe("Selected range includes unloaded rows. Load rows or use server export.")
  })

  it("copies materialized group rows using the clipboard cell resolver", async () => {
    const originalClipboard = navigator.clipboard
    const writeText = vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    })
    const { clipboard, lastAction, selectionRange } = createClipboardHarness({
      rowNodes: [
        {
          rowId: "group:status:new",
          kind: "group",
          data: { rowId: "group:status:new", a: "Status: New", b: "", c: "" },
          groupMeta: { groupKey: "status:new" },
        },
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        { rowId: "r2", kind: "leaf", data: { rowId: "r2", a: "A2", b: "B2", c: "C2" } },
      ],
      readClipboardCell: (row, columnKey) => row.kind === "group"
        ? String(row.data?.[columnKey as keyof DemoRow] ?? "")
        : String(row.data[columnKey as keyof DemoRow] ?? ""),
    })
    selectionRange.value = { startRow: 0, endRow: 2, startColumn: 0, endColumn: 0 }

    try {
      const copied = await clipboard.copySelectedCells("keyboard")

      expect(copied).toBe(true)
      expect(writeText).toHaveBeenCalledWith("Status: New\nA1\nA2")
      expect(lastAction.value).toContain("Copied 3x1 cells")
      expect(clipboard.pendingClipboardRange.value).toEqual({ startRow: 0, endRow: 2, startColumn: 0, endColumn: 0 })
    } finally {
      clipboard.clearPendingClipboardOperation(false, true)
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: originalClipboard,
      })
    }
  })

  it("blocks copy over server-backed grouped placeholder rows as group rows", async () => {
    const { clipboard, lastAction } = createClipboardHarness({
      rowNodes: [
        {
          rowId: "__datagrid_group_placeholder__:status:new",
          kind: "group",
          __placeholder: true,
          groupMeta: { groupKey: "status:new" },
        },
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        { rowId: "r2", kind: "leaf", data: { rowId: "r2", a: "A2", b: "B2", c: "C2" } },
      ],
    })

    const copied = await clipboard.copySelectedCells("keyboard")

    expect(copied).toBe(false)
    expect(lastAction.value).toBe("Selected range includes group rows. Use leaf rows or server export.")
  })

  it("blocks clipboard operations when virtual selection metadata is stale", async () => {
    const { clipboard, lastAction } = createClipboardHarness({
      selectionSnapshot: {
        activeRangeIndex: 0,
        activeCell: { rowIndex: 0, colIndex: 0, rowId: "r1" },
        ranges: [{
          startRow: 0,
          endRow: 1,
          startCol: 0,
          endCol: 1,
          startRowId: "r1",
          endRowId: "r2",
          anchor: { rowIndex: 0, colIndex: 0, rowId: "r1" },
          focus: { rowIndex: 1, colIndex: 1, rowId: "r2" },
          virtual: {
            anchorCell: { rowIndex: 0, colIndex: 0, rowId: "r1" },
            focusCell: { rowIndex: 1, colIndex: 1, rowId: "r2" },
            startRowIndex: 0,
            endRowIndex: 1,
            startColumnIndex: 0,
            endColumnIndex: 1,
            rowIds: [
              { rowIndex: 0, rowId: "r1" },
              { rowIndex: 1, rowId: "r2" },
            ],
            coverage: {
              isFullyLoaded: true,
              loadedRowCount: 2,
              totalRowCount: 2,
              missingIntervals: [],
              rowIds: [
                { rowIndex: 0, rowId: "r1" },
                { rowIndex: 1, rowId: "r2" },
              ],
              scanLimited: false,
            },
            projectionStale: true,
            staleReason: "projection-change",
            isVirtualSelection: true,
          },
        }],
      },
    })

    const copied = await clipboard.copySelectedCells("keyboard")

    expect(copied).toBe(false)
    expect(lastAction.value).toBe(
      "Selected range changed after projection update. Refresh or reselect before using this operation.",
    )
  })

  it("allows clipboard operations when virtual selection coverage is fully materialized", async () => {
    const { clipboard, lastAction } = createClipboardHarness({
      selectionSnapshot: {
        activeRangeIndex: 0,
        activeCell: { rowIndex: 0, colIndex: 0, rowId: "r1" },
        ranges: [{
          startRow: 0,
          endRow: 1,
          startCol: 0,
          endCol: 1,
          startRowId: "r1",
          endRowId: "r2",
          anchor: { rowIndex: 0, colIndex: 0, rowId: "r1" },
          focus: { rowIndex: 1, colIndex: 1, rowId: "r2" },
          virtual: {
            anchorCell: { rowIndex: 0, colIndex: 0, rowId: "r1" },
            focusCell: { rowIndex: 1, colIndex: 1, rowId: "r2" },
            startRowIndex: 0,
            endRowIndex: 1,
            startColumnIndex: 0,
            endColumnIndex: 1,
            rowIds: [
              { rowIndex: 0, rowId: "r1" },
              { rowIndex: 1, rowId: "r2" },
            ],
            coverage: {
              isFullyLoaded: true,
              loadedRowCount: 2,
              totalRowCount: 2,
              missingIntervals: [],
              rowIds: [
                { rowIndex: 0, rowId: "r1" },
                { rowIndex: 1, rowId: "r2" },
              ],
              scanLimited: false,
            },
            projectionStale: false,
            isVirtualSelection: true,
          },
        }],
      },
    })

    const copied = await clipboard.copySelectedCells("keyboard")

    expect(copied).toBe(true)
    expect(lastAction.value).toBe(
      "Copied 2x2 cells (keyboard); system clipboard unavailable, using in-memory clipboard",
    )
  })

  it("blocks copy when the selected range includes detectable placeholder rows", async () => {
    const { clipboard, lastAction } = createClipboardHarness({
      rowNodes: [
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        { rowId: "__datagrid_placeholder__:1", kind: "leaf", __placeholder: true, data: { rowId: "r2", a: "", b: "", c: "" } },
        { rowId: "r3", kind: "leaf", data: { rowId: "r3", a: "A3", b: "B3", c: "C3" } },
      ],
    })

    const copied = await clipboard.copySelectedCells("keyboard")

    expect(copied).toBe(false)
    expect(lastAction.value).toBe("Selected range includes unloaded rows. Load rows or use server export.")
  })

  it("blocks cut when the selected range includes unloaded rows", async () => {
    const { clipboard, lastAction } = createClipboardHarness({
      rowNodes: [
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        null,
        { rowId: "r3", kind: "leaf", data: { rowId: "r3", a: "A3", b: "B3", c: "C3" } },
      ],
    })

    const cut = await clipboard.cutSelectedCells("keyboard")

    expect(cut).toBe(false)
    expect(lastAction.value).toBe("Selected range includes unloaded rows. Load rows or use server export.")
  })

  it("delegates virtual copy to the configured server clipboard handler", async () => {
    const copy = vi.fn(async (_request: Parameters<NonNullable<DataGridAppServerClipboardOperations["copy"]>>[0]) => ({
      ok: true,
      payload: "A1\tB1\nA2\tB2",
      message: "Server copied 4 cells",
    }))
    const { clipboard, lastAction } = createClipboardHarness({
      selectionSnapshot: createVirtualClipboardSelectionSnapshot({
        startRow: 0,
        endRow: 1,
        startColumn: 0,
        endColumn: 1,
        missingIntervals: [{ startRow: 1, endRow: 1 }],
      }),
      rowNodes: [
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        null,
        { rowId: "r3", kind: "leaf", data: { rowId: "r3", a: "A3", b: "B3", c: "C3" } },
      ],
      serverClipboardOperations: { copy },
    })

    const copied = await clipboard.copySelectedCells("keyboard")

    expect(copied).toBe(true)
    expect(copy).toHaveBeenCalledWith(expect.objectContaining({
      operation: "copy",
      trigger: "keyboard",
      range: { startRow: 0, endRow: 1, startColumn: 0, endColumn: 1 },
      columns: ["a", "b"],
    }))
    expect(lastAction.value).toBe("Server copied 4 cells")
    expect(clipboard.isCellInPendingClipboardRange(0, 0)).toBe(true)
  })

  it("delegates virtual paste targets to the configured server clipboard handler", async () => {
    const pasteResults: DataGridClipboardPasteResult[] = []
    const paste = vi.fn(async (_request: Parameters<NonNullable<DataGridAppServerClipboardOperations["paste"]>>[0]) => ({
      ok: true,
      message: "Server pasted 3 cells",
    }))
    const { clipboard, currentCell, lastAction, rows, selectionRange } = createClipboardHarness({
      selectionSnapshot: createVirtualClipboardSelectionSnapshot({
        startRow: 0,
        endRow: 2,
        startColumn: 0,
        endColumn: 0,
        missingIntervals: [{ startRow: 1, endRow: 2 }],
      }),
      serverClipboardOperations: { paste },
      onPasteResult: result => pasteResults.push(result),
    })
    const readText = vi.fn<() => Promise<string>>().mockResolvedValue("X")
    const originalClipboard = navigator.clipboard

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined),
        readText,
      },
    })

    try {
      selectionRange.value = {
        startRow: 0,
        endRow: 2,
        startColumn: 0,
        endColumn: 0,
      }
      currentCell.value = { rowIndex: 0, columnIndex: 0 }

      const applied = await clipboard.pasteSelectedCells("context-menu")

      expect(applied).toBe(true)
      expect(paste).toHaveBeenCalledWith(expect.objectContaining({
        trigger: "context-menu",
        mode: "default",
        targetRanges: [{ startRow: 0, endRow: 2, startColumn: 0, endColumn: 0 }],
        columns: ["a"],
        matrix: [["X"]],
      }))
      expect(lastAction.value).toBe("Server pasted 3 cells")
      expect(pasteResults).toEqual([])
      expect(rows.value).toEqual([
        { rowId: "r1", a: "A1", b: "B1", c: "C1" },
        { rowId: "r2", a: "A2", b: "B2", c: "C2" },
        { rowId: "r3", a: "A3", b: "B3", c: "C3" },
      ])
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: originalClipboard,
      })
    }
  })

  it("blocks paste targets that include grouped projection rows", async () => {
    const { clipboard, currentCell, lastAction, rows, selectionRange } = createClipboardHarness({
      rowNodes: [
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        { rowId: "group:status:new", kind: "group", groupMeta: { groupKey: "status:new" } },
        { rowId: "r3", kind: "leaf", data: { rowId: "r3", a: "A3", b: "B3", c: "C3" } },
      ],
    })

    selectionRange.value = {
      startRow: 0,
      endRow: 0,
      startColumn: 0,
      endColumn: 0,
    }
    await clipboard.copySelectedCells("keyboard")
    selectionRange.value = {
      startRow: 1,
      endRow: 1,
      startColumn: 0,
      endColumn: 0,
    }
    currentCell.value = { rowIndex: 1, columnIndex: 0 }

    const applied = await clipboard.pasteSelectedCells("keyboard")

    expect(applied).toBe(false)
    expect(lastAction.value).toBe("Paste target includes group rows. Use leaf rows or server operation.")
    expect(rows.value[1]).toEqual({ rowId: "r2", a: "A2", b: "B2", c: "C2" })
  })

  it("blocks paste targets that include unloaded rows", async () => {
    const { clipboard, currentCell, lastAction, rows, selectionRange } = createClipboardHarness({
      rowNodes: [
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        null,
        { rowId: "r3", kind: "leaf", data: { rowId: "r3", a: "A3", b: "B3", c: "C3" } },
      ],
    })

    selectionRange.value = {
      startRow: 0,
      endRow: 0,
      startColumn: 0,
      endColumn: 0,
    }
    await clipboard.copySelectedCells("keyboard")
    selectionRange.value = {
      startRow: 1,
      endRow: 1,
      startColumn: 0,
      endColumn: 0,
    }
    currentCell.value = { rowIndex: 1, columnIndex: 0 }

    const applied = await clipboard.pasteSelectedCells("keyboard")

    expect(applied).toBe(false)
    expect(lastAction.value).toBe("Paste target includes unloaded rows. Load rows or use server operation.")
    expect(rows.value[0]).toEqual({ rowId: "r1", a: "A1", b: "B1", c: "C1" })
    expect(rows.value[1]).toEqual({ rowId: "r2", a: "A2", b: "B2", c: "C2" })
  })

  it("blocks paste targets that include placeholder rows", async () => {
    const { clipboard, currentCell, lastAction, rows, selectionRange } = createClipboardHarness({
      rowNodes: [
        { rowId: "r1", kind: "leaf", data: { rowId: "r1", a: "A1", b: "B1", c: "C1" } },
        { rowId: "__datagrid_placeholder__:1", kind: "leaf", __placeholder: true, data: { rowId: "r2", a: "", b: "", c: "" } },
        { rowId: "r3", kind: "leaf", data: { rowId: "r3", a: "A3", b: "B3", c: "C3" } },
      ],
    })

    selectionRange.value = {
      startRow: 0,
      endRow: 0,
      startColumn: 0,
      endColumn: 0,
    }
    await clipboard.copySelectedCells("keyboard")
    selectionRange.value = {
      startRow: 1,
      endRow: 1,
      startColumn: 0,
      endColumn: 0,
    }
    currentCell.value = { rowIndex: 1, columnIndex: 0 }

    const applied = await clipboard.pasteSelectedCells("keyboard")

    expect(applied).toBe(false)
    expect(lastAction.value).toBe("Paste target includes unloaded rows. Load rows or use server operation.")
    expect(rows.value[0]).toEqual({ rowId: "r1", a: "A1", b: "B1", c: "C1" })
    expect(rows.value[1]).toEqual({ rowId: "r2", a: "A2", b: "B2", c: "C2" })
  })

  it("blocks paste targets with unloaded virtual selection metadata before applying edits", async () => {
    const selectionSnapshot: DataGridSelectionSnapshot = {
      activeRangeIndex: 0,
      activeCell: { rowIndex: 0, colIndex: 0, rowId: "r1" },
      ranges: [{
        startRow: 0,
        endRow: 2,
        startCol: 0,
        endCol: 0,
        startRowId: "r1",
        endRowId: "r3",
        anchor: { rowIndex: 0, colIndex: 0, rowId: "r1" },
        focus: { rowIndex: 2, colIndex: 0, rowId: "r3" },
        virtual: {
          anchorCell: { rowIndex: 0, colIndex: 0, rowId: "r1" },
          focusCell: { rowIndex: 2, colIndex: 0, rowId: "r3" },
          startRowIndex: 0,
          endRowIndex: 2,
          startColumnIndex: 0,
          endColumnIndex: 0,
          rowIds: [{ rowIndex: 0, rowId: "r1" }],
          coverage: {
            isFullyLoaded: false,
            loadedRowCount: 1,
            totalRowCount: 3,
            missingIntervals: [{ startRow: 1, endRow: 2 }],
            rowIds: [{ rowIndex: 0, rowId: "r1" }],
            scanLimited: false,
          },
          projectionStale: false,
          isVirtualSelection: true,
        },
      }],
    }
    const { clipboard, currentCell, lastAction, rows, selectionRange } = createClipboardHarness({
      selectionSnapshot,
    })
    const readText = vi.fn<() => Promise<string>>().mockResolvedValue("X")
    const originalClipboard = navigator.clipboard

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn<(_: string) => Promise<void>>().mockResolvedValue(undefined),
        readText,
      },
    })

    try {
      selectionRange.value = {
        startRow: 0,
        endRow: 2,
        startColumn: 0,
        endColumn: 0,
      }
      currentCell.value = { rowIndex: 0, columnIndex: 0 }

      const applied = await clipboard.pasteSelectedCells("keyboard")

      expect(applied).toBe(false)
      expect(lastAction.value).toBe("Paste target includes unloaded rows. Load rows or use server operation.")
      expect(rows.value).toEqual([
        { rowId: "r1", a: "A1", b: "B1", c: "C1" },
        { rowId: "r2", a: "A2", b: "B2", c: "C2" },
        { rowId: "r3", a: "A3", b: "B3", c: "C3" },
      ])
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: originalClipboard,
      })
    }
  })
})
