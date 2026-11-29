import { ref } from "vue"
import { validateDataGridCellDraftValue } from "../packages/datagrid-core/dist/src/cells/runtime.js"
import { useDataGridAppClipboard } from "../packages/datagrid-vue/dist/headless/app/useDataGridAppClipboard.js"
import { parseDataGridClipboardTsv } from "../packages/datagrid-orchestration/dist/src/clipboard/clipboardTsv.js"

const ROWS = Number(process.env.BENCH_CLIPBOARD_ROWS ?? 1_000)
const COLUMNS = Number(process.env.BENCH_CLIPBOARD_COLUMNS ?? 20)
const WARMUPS = Number(process.env.BENCH_WARMUPS ?? 1)
const SAMPLES = Number(process.env.BENCH_SAMPLES ?? 3)
const cases = [
  { name: "small-valid", rows: 2, columns: 2, rejectedPercent: 0 },
  { name: "small-mixed", rows: 2, columns: 2, rejectedPercent: 50 },
  ...[0, 1, 50, 100].map(rejectedPercent => ({
    name: `20k-${rejectedPercent}pct-rejected`,
    rows: ROWS,
    columns: COLUMNS,
    rejectedPercent,
  })),
]

const results = []
for (const scenario of cases) {
  const runs = []
  for (let iteration = -WARMUPS; iteration < SAMPLES; iteration += 1) {
    const measured = await runScenario(scenario)
    if (iteration >= 0) runs.push(measured)
  }
  results.push(aggregate(scenario, runs))
}

const report = {
  benchmark: "authoritative-vue-clipboard-application",
  generatedAt: new Date().toISOString(),
  methodology: {
    rows: ROWS,
    columns: COLUMNS,
    warmupsPerCase: WARMUPS,
    measuredRunsPerCase: SAMPLES,
    rejectionPlacement: "deterministic row-major every floor(100/rejectedPercent)th cell, with the final needed cells invalid",
    parserAndValidator: "measured separately over the exact payload/matrix; these independent stages are not added as an exact decomposition of overall paste time",
    diagnosticConstruction: "performed inside the authoritative operation; not separately exposed; serialized result cost and JSON payload size are recorded separately",
    historySnapshotSize: "JSON byte length of captured before/after row snapshots; proxy for retained data size, not V8 heap allocation",
    memory: "post-GC heap delta around the clipboard operation; noisy process-level estimate",
  },
  cases: results,
}

const output = process.env.BENCH_OUTPUT_JSON ?? "artifacts/performance/bench-datagrid-clipboard-result-ratios.json"
const { mkdirSync, writeFileSync } = await import("node:fs")
const { dirname, resolve } = await import("node:path")
mkdirSync(dirname(resolve(output)), { recursive: true })
writeFileSync(output, JSON.stringify(report, null, 2) + "\n")
for (const item of results) {
  console.log(`${item.name}: overall p50=${item.overallLatencyMs.p50.toFixed(3)}ms parse=${item.tsvParseMs.p50.toFixed(3)}ms validation=${item.validationMs.p50.toFixed(3)}ms result-json=${item.diagnosticSerializationMs.p50.toFixed(3)}ms rejected=${item.rejectedCount} diagnostic=${item.diagnosticPayloadBytes}B history=${item.historySnapshotBytes}B heapΔ=${item.heapDeltaMb.p50.toFixed(2)}MB`)
}
console.log(`CLIPBOARD_RESULT_BENCHMARK ${resolve(output)}`)

async function runScenario(scenario) {
  const cellCount = scenario.rows * scenario.columns
  const invalidCount = Math.floor(cellCount * scenario.rejectedPercent / 100)
  let invalidSeen = 0
  const matrix = Array.from({ length: scenario.rows }, (_, row) => Array.from({ length: scenario.columns }, (_, column) => {
    const linearIndex = row * scenario.columns + column
    const isInvalid = linearIndex >= cellCount - invalidCount
    if (isInvalid) invalidSeen += 1
    return isInvalid ? "not-a-number" : "1"
  }))
  const payload = matrix.map(row => row.join("\t")).join("\n")
  const parsed = parseDataGridClipboardTsv(payload)
  const rows = ref(Array.from({ length: scenario.rows }, (_, rowIndex) => ({
    rowId: `r${rowIndex}`,
    ...Object.fromEntries(Array.from({ length: scenario.columns }, (_, columnIndex) => [`c${columnIndex}`, "0"])),
  })))
  const columns = ref(Array.from({ length: scenario.columns }, (_, index) => ({
    key: `c${index}`,
    column: { key: `c${index}`, dataType: "number" },
  })))
  const range = { startRow: 0, endRow: scenario.rows - 1, startColumn: 0, endColumn: scenario.columns - 1 }
  const history = []
  let result
  Object.defineProperty(globalThis.navigator, "clipboard", {
    configurable: true,
    value: { readText: async () => payload },
  })
  const getNode = index => {
    const data = rows.value[index]
    return data ? { rowId: data.rowId, kind: "leaf", data } : null
  }
  const runtime = {
    api: {
      rows: {
        getCount: () => rows.value.length,
        get: getNode,
        getSnapshot: () => ({ projection: { recomputeVersion: 1 } }),
        applyEdits: async updates => {
          const updateById = new Map(updates.map(update => [update.rowId, update.data]))
          rows.value = rows.value.map(row => updateById.has(row.rowId)
            ? { ...row, ...updateById.get(row.rowId) }
            : row)
        },
      },
    },
    getBodyRowAtIndex: getNode,
    resolveBodyRowIndexById: rowId => rows.value.findIndex(row => row.rowId === rowId),
  }
  const captureForIds = rowIds => rows.value.filter(row => rowIds.includes(row.rowId)).map(row => ({ ...row }))
  const clipboard = useDataGridAppClipboard({
    mode: ref("base"), runtime, totalRows: ref(scenario.rows), visibleColumns: columns,
    viewportRowStart: ref(0), resolveSelectionRange: () => range,
    resolveCurrentCellCoord: () => ({ rowIndex: 0, columnIndex: 0 }),
    applySelectionRange: () => undefined, clearCellSelection: () => undefined,
    captureRowsSnapshot: () => rows.value.map(row => ({ ...row })),
    captureRowsSnapshotForRowIds: captureForIds,
    recordEditTransaction: (before, after) => history.push({ before, after }),
    readCell: (row, key) => String(row.data[key] ?? ""), isCellEditable: () => true,
    syncViewport: () => undefined, onPasteResult: value => { result = value },
  })

  const validationStart = performance.now()
  let validationRejected = 0
  for (let row = 0; row < scenario.rows; row += 1) {
    for (let column = 0; column < scenario.columns; column += 1) {
      const value = parsed[row]?.[column] ?? ""
      if (!validateDataGridCellDraftValue({
        column: columns.value[column].column,
        row: rows.value[row],
        draft: value,
      }).valid) validationRejected += 1
    }
  }
  const validationMs = performance.now() - validationStart
  const parseStart = performance.now()
  parseDataGridClipboardTsv(payload)
  const tsvParseMs = performance.now() - parseStart

  globalThis.gc?.()
  const heapBefore = process.memoryUsage().heapUsed
  const operationStart = performance.now()
  await clipboard.pasteSelectedCells("keyboard")
  const overallLatencyMs = performance.now() - operationStart
  globalThis.gc?.()
  const heapDeltaMb = (process.memoryUsage().heapUsed - heapBefore) / 1024 / 1024
  const diagnosticStart = performance.now()
  const diagnosticJson = JSON.stringify(result)
  const diagnosticSerializationMs = performance.now() - diagnosticStart
  const historySnapshotBytes = history.reduce((sum, entry) => sum
    + Buffer.byteLength(JSON.stringify(entry.before))
    + Buffer.byteLength(JSON.stringify(entry.after)), 0)
  if (invalidSeen !== validationRejected || result.rejectedCount !== invalidCount) {
    throw new Error(`${scenario.name}: expected ${invalidCount} rejected cells, got ${result.rejectedCount}`)
  }
  if (result.attemptedCount !== result.appliedCount + result.unchangedCount + result.rejectedCount) {
    throw new Error(`${scenario.name}: attempted count invariant failed`)
  }
  return {
    overallLatencyMs,
    tsvParseMs,
    validationMs,
    validationRejected,
    diagnosticSerializationMs,
    diagnosticPayloadBytes: Buffer.byteLength(diagnosticJson),
    historySnapshotBytes,
    heapDeltaMb,
    attemptedCount: result.attemptedCount,
    appliedCount: result.appliedCount,
    unchangedCount: result.unchangedCount,
    rejectedCount: result.rejectedCount,
  }
}

function aggregate(scenario, runs) {
  const output = { name: scenario.name, cells: scenario.rows * scenario.columns, rejectedPercent: scenario.rejectedPercent }
  for (const key of Object.keys(runs[0])) {
    const values = runs.map(run => run[key]).sort((a, b) => a - b)
    output[key] = typeof values[0] === "number" && key.endsWith("Ms") || key === "heapDeltaMb"
      ? { p50: percentile(values, 0.5), p95: percentile(values, 0.95), min: values[0], max: values.at(-1) }
      : values[0]
  }
  return output
}

function percentile(values, quantile) {
  return values[Math.max(0, Math.ceil(values.length * quantile) - 1)]
}
