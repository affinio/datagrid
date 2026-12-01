import { computed, type ComputedRef, type Ref } from "vue"
import type { DataGridColumnSnapshot } from "@affino/datagrid-core"
import { useDataGridHeaderResizeOrchestration } from "../advanced"
import type { DataGridHeaderResizeEdge } from "../composables/useDataGridHeaderResizeOrchestration"
import { shouldPrioritizeNativeScrollForMouseEvent } from "./dataGridMouseEventGuards"
import {
  resolveDataGridAppInteractionOwnerSnapshot,
  type DataGridAppInteractionOwnerSnapshot,
} from "./dataGridInteractionOwner"

export interface UseDataGridAppHeaderResizeOptions<TRow> {
  visibleColumns: Ref<readonly DataGridColumnSnapshot[]>
  rows: Ref<readonly TRow[]>
  persistColumnWidth?: (columnKey: string, width: number) => void
  defaultColumnWidth?: number
  minColumnWidth?: number
  autoSizeSampleLimit?: number
  autoSizeCharWidth?: number
  autoSizeHorizontalPadding?: number
  autoSizeMaxWidth?: number
  isFillDragging: () => boolean
  stopFillSelection: () => void
  isDragSelecting: () => boolean
  stopDragSelection: () => void
  readCellText: (row: TRow, columnKey: string) => string
}

export interface UseDataGridAppHeaderResizeResult {
  isColumnResizing: Ref<boolean>
  interactionOwnerSnapshot: ComputedRef<DataGridAppInteractionOwnerSnapshot>
  startResize: (event: MouseEvent, key: string, edge?: DataGridHeaderResizeEdge) => void
  handleResizeDoubleClick: (event: MouseEvent, key: string) => void
  applyColumnResizeFromPointer: (clientX: number) => void
  stopColumnResize: () => void
  resolveColumnRenderWidth: (columnKey: string) => number
  dispose: () => void
}

function isHeaderResizableColumn(column: DataGridColumnSnapshot): boolean {
  return column.column.meta?.isSystem !== true
}

export function useDataGridAppHeaderResize<TRow>(
  options: UseDataGridAppHeaderResizeOptions<TRow>,
): UseDataGridAppHeaderResizeResult {
  const defaultColumnWidth = options.defaultColumnWidth ?? 140
  const minColumnWidth = options.minColumnWidth ?? 80

  const headerResize = useDataGridHeaderResizeOrchestration<TRow>({
    resolveColumnBaseWidth: (columnKey) => {
      const snapshot = options.visibleColumns.value.find(column => column.key === columnKey)
      return snapshot?.width ?? defaultColumnWidth
    },
    resolveColumnLabel: (columnKey) => {
      return options.visibleColumns.value.find(column => column.key === columnKey)?.column.label ?? columnKey
    },
    resolveRowsForAutoSize: () => options.rows.value,
    resolveCellText: (row, columnKey) => options.readCellText(row, columnKey),
    resolveColumnWidthOverride: (columnKey) => {
      return options.visibleColumns.value.find(column => column.key === columnKey)?.width ?? null
    },
    resolveColumnMinWidth: columnKey => {
      const column = options.visibleColumns.value.find(snapshot => snapshot.key === columnKey)
      return Math.max(minColumnWidth, column?.column.minWidth ?? 0)
    },
    applyColumnWidth: (columnKey, width) => {
      options.persistColumnWidth?.(columnKey, width)
    },
    isColumnResizable: (columnKey) => options.visibleColumns.value.some(column => (
      column.key === columnKey && isHeaderResizableColumn(column)
    )),
    isFillDragging: () => options.isFillDragging(),
    stopFillSelection: () => {
      options.stopFillSelection()
    },
    isDragSelecting: () => options.isDragSelecting(),
    stopDragSelection: () => {
      options.stopDragSelection()
    },
    setLastAction: () => undefined,
    autoSizeSampleLimit: options.autoSizeSampleLimit ?? 400,
    autoSizeCharWidth: options.autoSizeCharWidth ?? 7.2,
    autoSizeHorizontalPadding: options.autoSizeHorizontalPadding ?? 42,
    autoSizeMaxWidth: options.autoSizeMaxWidth ?? 640,
    resizeApplyMode: "sync",
  })

  const startResize = (event: MouseEvent, key: string, edge: DataGridHeaderResizeEdge = "right"): void => {
    if (shouldPrioritizeNativeScrollForMouseEvent(event)) {
      return
    }
    headerResize.onHeaderResizeHandleMouseDown(key, event, edge)
  }

  const handleResizeDoubleClick = (event: MouseEvent, key: string): void => {
    if (shouldPrioritizeNativeScrollForMouseEvent(event)) {
      return
    }
    headerResize.onHeaderResizeHandleDoubleClick(key, event)
  }

  const resolveColumnRenderWidth = (columnKey: string): number => {
    return options.visibleColumns.value.find(column => column.key === columnKey)?.width ?? defaultColumnWidth
  }

  const interactionOwnerSnapshot = computed(() => resolveDataGridAppInteractionOwnerSnapshot({
    columnResize: headerResize.isColumnResizing.value,
  }))

  return {
    isColumnResizing: headerResize.isColumnResizing,
    interactionOwnerSnapshot,
    startResize,
    handleResizeDoubleClick,
    applyColumnResizeFromPointer: headerResize.applyColumnResizeFromPointer,
    stopColumnResize: headerResize.stopColumnResize,
    resolveColumnRenderWidth,
    dispose: headerResize.dispose,
  }
}
