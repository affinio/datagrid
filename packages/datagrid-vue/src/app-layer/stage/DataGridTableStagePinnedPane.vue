<template>
  <div
    class="grid-body-pane"
    :class="[
      pane.side === 'left' ? 'grid-body-pane--left' : 'grid-body-pane--right',
      layoutMode === 'auto-height' ? 'grid-body-pane--layout-auto-height' : 'grid-body-pane--layout-fill',
    ]"
    :style="pane.style"
    @wheel="renderApi.handleLinkedViewportWheel"
  >
    <slot name="chrome" />
    <DataGridTableStageOverlayLayer
      layer-class="grid-selection-overlay--pane-seam"
      :selection-segments="pane.selectionSeamOverlaySegments"
      :fill-preview-segments="pane.fillPreviewSeamOverlaySegments"
      :move-preview-segments="pane.movePreviewSeamOverlaySegments"
      :lanes="pane.seamOverlayLanes"
    />
    <DataGridTableStageOverlayLayer
      layer-class="grid-selection-overlay--pane-seam grid-selection-overlay--sticky"
      :selection-segments="stickyRow?.selectionSeamOverlaySegments?.[pane.side] ?? []"
      :fill-preview-segments="[]"
      :move-preview-segments="[]"
    />
    <div :ref="pane.contentRef ?? undefined" class="grid-pane-content" :style="pane.contentStyle" @contextmenu="handleContextMenu">
      <div v-if="(pane.topSpacerHeight ?? viewport.topSpacerHeight) > 0" class="grid-spacer" :style="{ height: `${pane.topSpacerHeight ?? viewport.topSpacerHeight}px` }" />
      <div
        v-for="{ row, rowOffset, viewportRowOffset, absoluteRowIndex, isSticky, isStickySource } in paneRowSlots"
        :key="resolvePaneRowKey(row, rowOffset, isSticky)"
        class="grid-row"
        :role="pane.showIndexColumn || pane.columns.length > 0 ? 'row' : undefined"
        :class="[rows.rowClass(row), renderApi.rowStateClasses(row, rowOffset), { 'grid-row--autosize-probe': rows.isRowAutosizeProbe(row, viewportRowOffset), 'grid-row--sticky-top': isSticky, 'grid-row--sticky-source-hidden': isStickySource }]"
        :style="[renderApi.paneRowStyle(row, rowOffset, pane.width), isSticky ? stickyRow?.style : undefined]"
        :data-datagrid-row-layer="isSticky ? 'sticky-top' : 'body'"
        :data-row-index="absoluteRowIndex"
        :aria-rowindex="pane.showIndexColumn || pane.columns.length > 0 ? absoluteRowIndex + 1 : undefined"
        :aria-expanded="renderApi.rowAriaExpanded(row)"
        :aria-label="renderApi.rowAriaLabel(row, rowOffset)"
        :aria-disabled="renderApi.rowAriaDisabled(row, rowOffset)"
        @click="renderApi.handleRowContainerClick(row)"
        @mouseenter="renderApi.setHoveredRow(row, rowOffset)"
      >
        <div
          v-if="pane.showIndexColumn"
          class="grid-cell grid-cell--index grid-cell--index-number datagrid-stage__row-index-cell"
          :class="[
            renderApi.rowIndexCellClasses(row, viewportRowOffset),
            {
              'grid-cell--pinned-divider-right': pane.side === 'left' && pane.columns.length > 0,
            },
          ]"
          :style="renderApi.rowIndexCellStyle(row, viewportRowOffset)"
          :data-row-id="String(row.rowId)"
          :data-row-id-type="typeof row.rowId"
          :data-row-index="absoluteRowIndex"
          :aria-rowindex="absoluteRowIndex + 1"
          aria-colindex="1"
          role="rowheader"
          :tabindex="isStickySource ? -1 : renderApi.rowIndexTabIndex(row)"
          :draggable="renderApi.isRowIndexDraggable(row)"
          @pointerdown.stop="renderApi.handleRowIndexPointerDownSafe($event, row, viewportRowOffset)"
          @click.stop="renderApi.handleRowIndexClickSafe(row, viewportRowOffset, $event)"
          @keydown.stop="renderApi.handleRowIndexKeydown($event, row, viewportRowOffset)"
          @dragstart.stop="renderApi.handleRowIndexDragStart($event, row, viewportRowOffset)"
          @dragover.stop="renderApi.handleRowIndexDragOver($event, row, viewportRowOffset)"
          @drop.stop="renderApi.handleRowIndexDrop($event, row, viewportRowOffset)"
          @dragend.stop="renderApi.handleRowIndexDragEnd()"
        >
          {{ rows.rowIndexLabel(row, viewportRowOffset) }}
          <button
            v-if="mode === 'base'"
            type="button"
            class="row-resize-handle"
            aria-label="Resize rows"
            @mousedown.stop="rows.startRowResize($event, row, viewportRowOffset)"
            @touchstart.stop.passive="startRowTouchResize($event, row, viewportRowOffset)"
            @touchmove.stop.passive="handleRowTouchResizeMove($event)"
            @touchend.stop.passive="handleRowTouchResizeEnd($event)"
            @touchcancel.stop.passive="handleRowTouchResizeEnd($event)"
            @click.stop
            @dblclick.stop="rows.autosizeRow($event, row, viewportRowOffset)"
          />
        </div>
        <div
          v-for="{ column, columnOffset, columnIndex } in paneColumnSlots"
          :key="resolvePaneCellKey(row, column)"
          class="grid-cell"
          :class="[
            'datagrid-stage__cell',
            pane.side === 'left' ? 'grid-cell--pinned-left' : 'grid-cell--pinned-right',
            pane.side === 'left' && columnOffset < pane.columns.length - 1 ? 'grid-cell--pinned-divider-right' : null,
            pane.side === 'right' && columnOffset > 0 ? 'grid-cell--pinned-divider-left' : null,
            renderApi.builtInCellClasses(row, viewportRowOffset, column, columnIndex),
            renderApi.cellStateClasses(row, viewportRowOffset, columnIndex),
            renderApi.resolveCellCustomClass(row, viewportRowOffset, column, columnIndex),
          ]"
          :style="[
            renderApi.columnStyle(column.key),
            renderApi.bodyCellPresentationStyle(column),
            renderApi.bodyCellSelectionStyle(row, column, viewportRowOffset, columnIndex),
            renderApi.resolveCellCustomStyle(row, viewportRowOffset, column, columnIndex),
          ]"
          :id="isStickySource ? undefined : renderApi.cellDomId(row, column)"
          :data-row-id="String(row.rowId)"
          :data-column-key="column.key"
          :data-row-index="absoluteRowIndex"
          :data-column-index="columnIndex"
          :data-datagrid-row-layer="isSticky ? 'sticky-top' : 'body'"
          :aria-rowindex="absoluteRowIndex + 1"
          :aria-colindex="columnIndex + 1"
          :tabindex="isStickySource ? -1 : renderApi.cellTabIndex(viewportRowOffset, columnIndex)"
          :aria-selected="renderApi.cellAriaSelected(viewportRowOffset, columnIndex)"
          :role="renderApi.cellAriaRole(row, viewportRowOffset, column, columnIndex) ?? 'gridcell'"
          :aria-checked="renderApi.cellAriaChecked(row, viewportRowOffset, column, columnIndex)"
          :aria-pressed="renderApi.cellAriaPressed(row, viewportRowOffset, column, columnIndex)"
          :aria-label="renderApi.cellAriaLabel(row, viewportRowOffset, column, columnIndex)"
          :aria-disabled="renderApi.cellAriaDisabled(row, viewportRowOffset, column, columnIndex)"
          @mousedown.stop="renderApi.handleCellMouseDown($event, row, viewportRowOffset, columnIndex)"
          @click.stop="renderApi.handleBodyCellClick($event, row, viewportRowOffset, column, columnIndex)"
          @mousemove="renderApi.handleCellMouseMove($event, viewportRowOffset, columnIndex)"
          @mouseleave="renderApi.clearRangeMoveHandleHover()"
          @keydown.stop="renderApi.handleCellKeydown($event, row, viewportRowOffset, columnIndex)"
          @dblclick.stop="renderApi.startInlineEditIfAllowed(row, column, viewportRowOffset, $event)"
        >
          <button
            v-if="mode === 'base' && renderApi.isFillHandleCellSafe(viewportRowOffset, columnIndex) && renderApi.isCellEditableSafe(row, viewportRowOffset, column, columnIndex) && !renderApi.isEditingCellSafe(row, column.key)"
            type="button"
            class="cell-fill-handle"
            aria-label="Fill handle"
            tabindex="-1"
            @mousedown.stop="renderApi.handleFillHandleMouseDown($event)"
            @dblclick.stop="renderApi.handleFillHandleDoubleClick($event)"
            @touchstart.stop.passive="renderApi.handleFillHandleTouchStart($event)"
            @touchmove.stop.passive="renderApi.handleFillHandleTouchMove($event)"
            @touchend.stop.passive="renderApi.handleFillHandleTouchEnd($event)"
            @touchcancel.stop.passive="renderApi.handleFillHandleTouchEnd($event)"
          />
          <button
            v-if="renderApi.isTouchSelectionAnchorHandleCell(row, viewportRowOffset, columnIndex)"
            type="button"
            class="grid-touch-selection-handle"
            aria-label="Selection handle"
            tabindex="-1"
            @mousedown.stop.prevent="renderApi.handleTouchSelectionHandleMouseDown($event)"
            @touchstart.stop.passive="renderApi.handleTouchSelectionHandleTouchStart($event, row, viewportRowOffset, columnIndex)"
            @touchmove.stop.passive="renderApi.handleTouchSelectionHandleTouchMove($event)"
            @touchend.stop.passive="renderApi.handleTouchSelectionHandleTouchEnd($event)"
            @touchcancel.stop.passive="renderApi.handleTouchSelectionHandleTouchEnd($event)"
            @click.stop.prevent
            @contextmenu.stop.prevent
          />
          <button
            v-if="renderApi.isTouchRangeMoveHandleCell(row, viewportRowOffset, columnIndex)"
            type="button"
            class="grid-touch-range-move-handle"
            aria-label="Move selection"
            tabindex="-1"
            @mousedown.stop.prevent="renderApi.handleTouchRangeMoveHandleMouseDown($event)"
            @touchstart.stop.passive="renderApi.handleTouchRangeMoveHandleTouchStart($event, row, viewportRowOffset, columnIndex)"
            @touchmove.stop.passive="renderApi.handleTouchRangeMoveHandleTouchMove($event)"
            @touchend.stop.passive="renderApi.handleTouchRangeMoveHandleTouchEnd($event)"
            @touchcancel.stop.passive="renderApi.handleTouchRangeMoveHandleTouchEnd($event)"
            @click.stop.prevent
            @contextmenu.stop.prevent
          />
          <DataGridCellComboboxEditor
            v-if="renderApi.isSelectEditorCell(row, viewportRowOffset, column, columnIndex)"
            :value="renderApi.resolveSelectEditorValue(row, column)"
            :options="renderApi.resolveSelectEditorOptions(row, column)"
            :load-options="renderApi.resolveSelectEditorOptionsLoader(row, column)"
            :initial-filter="editing.editingCellInitialFilter"
            :open-on-mount="editing.editingCellOpenOnMount"
            :disabled="editing.editingCellPending"
            :aria-label="renderApi.cellEditorAriaLabel(row, viewportRowOffset, column, columnIndex)"
            :aria-invalid="editing.editingCellValidationMessage || editing.editingCellRejectedReason ? 'true' : undefined"
            @commit="renderApi.handleSelectEditorCommit"
            @cancel="renderApi.handleSelectEditorCancel"
            @options-resolved="renderApi.handleSelectEditorOptionsResolved(row, column, $event)"
          />
          <input
            v-else-if="renderApi.isDateEditorCell(row, viewportRowOffset, column, columnIndex)"
            class="cell-editor-control cell-editor-input cell-editor-input--date"
            :name="`datagrid-cell-editor-${column.key}`"
            :type="renderApi.resolveDateEditorInputType(row, column)"
            :value="editing.editingCellValue"
            :disabled="editing.editingCellPending"
            :aria-label="renderApi.cellEditorAriaLabel(row, viewportRowOffset, column, columnIndex)"
            :aria-invalid="editing.editingCellValidationMessage || editing.editingCellRejectedReason ? 'true' : undefined"
            :aria-busy="editing.editingCellPending ? 'true' : undefined"
            autofocus
            @mousedown.stop
            @click.stop
            @contextmenu.stop
            @input="renderApi.updateEditingCellValue(($event.target as HTMLInputElement).value)"
            @change="renderApi.handleDateEditorChange(($event.target as HTMLInputElement).value)"
            @keydown.stop="renderApi.handleEditorKeydown"
            @blur="renderApi.handleTextEditorBlur"
          />
          <input
            v-else-if="renderApi.isTextEditorCell(row, viewportRowOffset, column, columnIndex)"
            class="cell-editor-control cell-editor-input"
            :name="`datagrid-cell-editor-${column.key}`"
            :value="editing.editingCellValue"
            :disabled="editing.editingCellPending"
            :aria-label="renderApi.cellEditorAriaLabel(row, viewportRowOffset, column, columnIndex)"
            :aria-invalid="editing.editingCellValidationMessage || editing.editingCellRejectedReason ? 'true' : undefined"
            :aria-busy="editing.editingCellPending ? 'true' : undefined"
            autofocus
            @mousedown.stop
            @click.stop
            @contextmenu.stop
            @input="renderApi.updateEditingCellValue(($event.target as HTMLInputElement).value)"
            @keydown.stop="renderApi.handleEditorKeydown"
            @blur="renderApi.handleTextEditorBlur"
          />
          <template v-else-if="renderApi.shouldRenderCheckboxCell(row, column)">
            <span class="grid-checkbox-indicator" :class="renderApi.checkboxIndicatorClass(row, column)" aria-hidden="true">
              <span class="grid-checkbox-indicator__mark" :class="renderApi.checkboxIndicatorMarkClass(row, column)" />
            </span>
          </template>
          <DataGridCellContentRenderer
            v-else
            :content-key="resolvePaneCellContentKey(row, column)"
            :content="renderApi.renderResolvedCellContent(row, viewportRowOffset, column, columnIndex)"
          />
          <DataGridBodyColumnResizeHandle
            v-if="isBodyColumnResizeHandleVisible(column, columnIndex)"
            :column-key="column.key"
            :column-label="String(column.column.label ?? column.key)"
            :width="column.width ?? 140"
            :min-width="Math.max(80, column.column.minWidth ?? 0)"
            :max-width="column.column.maxWidth ?? 640"
            :start-resize="columns.startResize"
            :resize-by-keyboard="columns.resizeColumnByKeyboard ?? (() => false)"
          />
        </div>
      </div>
      <div v-if="(pane.bottomSpacerHeight ?? viewport.bottomSpacerHeight) > 0" class="grid-spacer" :style="{ height: `${pane.bottomSpacerHeight ?? viewport.bottomSpacerHeight}px` }" />
      <DataGridTableStageOverlayLayer
        :selection-segments="pane.selectionOverlaySegments"
        :fill-preview-segments="pane.fillPreviewOverlaySegments"
        :move-preview-segments="pane.movePreviewOverlaySegments"
        :lanes="pane.overlayLanes"
      />
      <DataGridTableStageOverlayLayer
        layer-class="grid-selection-overlay--sticky"
        :selection-segments="stickyRow?.selectionOverlaySegments?.[pane.side] ?? []"
        :fill-preview-segments="[]"
        :move-preview-segments="[]"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch, type PropType } from "vue"
import DataGridCellComboboxEditor from "../overlays/DataGridCellComboboxEditor.vue"
import {
  recordDataGridPerfSample,
  resolveDataGridPerfNow,
} from "../perf/dataGridPerfTrace"
import DataGridCellContentRenderer from "./DataGridCellContentRenderer"
import DataGridBodyColumnResizeHandle from "./DataGridBodyColumnResizeHandle.vue"
import DataGridTableStageOverlayLayer from "./DataGridTableStageOverlayLayer.vue"
import {
  useDataGridTableStageEditingSection,
  useDataGridTableStageColumnsSection,
  useDataGridTableStageLayoutMode,
  useDataGridTableStageMode,
  useDataGridTableStageRowsSection,
  useDataGridTableStageViewportSection,
} from "./dataGridTableStageContext"
import type {
  DataGridTableStageBodyColumn,
  DataGridTableStageBodyRow,
  DataGridTableStagePinnedPaneProps,
  DataGridTableStagePinnedPaneRenderApi,
  DataGridTableStageStickyRow,
} from "./dataGridTableStageBody.types"

const props = defineProps({
  columnResizeHandle: {
    type: String as PropType<"header" | "body-boundary">,
    default: "header",
  },
  pane: {
    type: Object as PropType<DataGridTableStagePinnedPaneProps>,
    required: true,
  },
  stickyRow: {
    type: Object as PropType<DataGridTableStageStickyRow | null>,
    default: null,
  },
  renderApi: {
    type: Object as PropType<DataGridTableStagePinnedPaneRenderApi>,
    required: true,
  },
  handleContextMenu: {
    type: Function as PropType<(event: MouseEvent) => void>,
    default: undefined,
  },
  perfTraceEnabled: {
    type: Boolean,
    default: false,
  },
})

const mode = useDataGridTableStageMode<Record<string, unknown>>()
const layoutMode = useDataGridTableStageLayoutMode<Record<string, unknown>>()
const viewport = useDataGridTableStageViewportSection<Record<string, unknown>>()
const rows = useDataGridTableStageRowsSection<Record<string, unknown>>()
const columns = useDataGridTableStageColumnsSection<Record<string, unknown>>()
const editing = useDataGridTableStageEditingSection<Record<string, unknown>>()
const handleContextMenu = props.handleContextMenu

const paneRowSlots = computed(() => {
  const stickyIndex = props.stickyRow?.placement.sourceIndex
  const slots = props.pane.displayRows.map((row, rowOffset) => {
    const absoluteRowIndex = props.renderApi.absoluteRowIndex(row, rowOffset)
    return {
      row,
      rowOffset,
      viewportRowOffset: props.renderApi.viewportRowOffset(row, rowOffset),
      absoluteRowIndex,
      isSticky: false,
      isStickySource: absoluteRowIndex === stickyIndex,
    }
  })
  const sticky = props.stickyRow
  if (sticky) {
    const rowOffset = sticky.placement.sourceIndex - viewport.value.viewportRowStart
    slots.push({
      row: sticky.row,
      rowOffset,
      viewportRowOffset: props.renderApi.viewportRowOffset(sticky.row, rowOffset),
      absoluteRowIndex: sticky.placement.sourceIndex,
      isSticky: true,
      isStickySource: false,
    })
  }
  return slots
})
const paneColumnSlots = computed(() => props.pane.columns.map((column, columnOffset) => ({
  column,
  columnOffset,
  columnIndex: props.renderApi.columnIndexByKey(column.key),
})))

function isBodyColumnResizeHandleVisible(column: DataGridTableStageBodyColumn, columnIndex: number): boolean {
  return props.columnResizeHandle === "body-boundary"
    && column.column.meta?.isSystem !== true
    && columnIndex < columns.value.visibleColumns.length - 1
}

function resolvePaneRowKey(row: DataGridTableStageBodyRow, rowOffset: number, isSticky = false): string {
  if (isSticky) return `sticky-${String(row.rowId)}-${props.pane.side}`
  if (props.pane.rowKeyMode !== "recycled") {
    return `${String(row.rowId)}-${props.pane.side}-row`
  }
  return `${props.pane.side}-recycled-row-${rowOffset}`
}

function resolvePaneCellKey(row: DataGridTableStageBodyRow, column: DataGridTableStageBodyColumn): string {
  if (props.pane.rowKeyMode !== "recycled") {
    return `${String(row.rowId)}-${props.pane.side}-${column.key}`
  }
  return String(column.key)
}

function hasAuthoredCellContentRenderer(row: DataGridTableStageBodyRow, column: DataGridTableStageBodyColumn): boolean {
  return typeof column.column.cellRenderer === "function"
    || (row.kind === "group" && typeof column.column.groupCellRenderer === "function")
}

function resolvePaneCellContentKey(row: DataGridTableStageBodyRow, column: DataGridTableStageBodyColumn): string | undefined {
  if (props.pane.rowKeyMode !== "recycled" || !hasAuthoredCellContentRenderer(row, column)) {
    return undefined
  }
  return `${String(row.rowId)}-${props.pane.side}-${column.key}`
}

function resolveRowWindowSignature(rows: readonly DataGridTableStageBodyRow[]): string {
  const rowCount = rows.length
  const firstRow = rows[0]
  const lastRow = rowCount > 0 ? rows[rowCount - 1] : null
  return `${rowCount}:${String(firstRow?.rowId ?? "none")}:${String(lastRow?.rowId ?? "none")}`
}

function resolveColumnWindowSignature(columns: DataGridTableStagePinnedPaneProps["columns"]): string {
  const columnCount = columns.length
  const firstColumn = columns[0]
  const lastColumn = columnCount > 0 ? columns[columnCount - 1] : null
  return `${columnCount}:${String(firstColumn?.key ?? "none")}:${String(lastColumn?.key ?? "none")}`
}

let activeTouchRowResizeId: number | null = null

function readTouchAt(touches: TouchList, identifier: number): Touch | null {
  const indexedTouches = touches as TouchList & { [index: number]: Touch | undefined }
  for (let index = 0; index < touches.length; index += 1) {
    const touch = typeof touches.item === "function" ? touches.item(index) : indexedTouches[index]
    if (touch?.identifier === identifier) {
      return touch
    }
  }
  return null
}

function readFirstTouch(touches: TouchList): Touch | null {
  const indexedTouches = touches as TouchList & { [index: number]: Touch | undefined }
  return (typeof touches.item === "function" ? touches.item(0) : indexedTouches[0]) ?? null
}

function createTouchRowResizeMouseEvent(type: "mousedown" | "mousemove" | "mouseup", touch: Touch): MouseEvent {
  return new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX: touch.clientX,
    clientY: touch.clientY,
  })
}

function startRowTouchResize(event: TouchEvent, row: DataGridTableStageBodyRow, rowOffset: number): void {
  const touch = event.touches.length === 1 ? readFirstTouch(event.touches) : null
  if (!touch) {
    activeTouchRowResizeId = null
    return
  }
  activeTouchRowResizeId = touch.identifier
  rows.value.startRowResize(createTouchRowResizeMouseEvent("mousedown", touch), row, rowOffset)
}

function handleRowTouchResizeMove(event: TouchEvent): void {
  if (activeTouchRowResizeId == null || typeof window === "undefined") {
    return
  }
  const touch = readTouchAt(event.touches, activeTouchRowResizeId)
  if (!touch) {
    return
  }
  window.dispatchEvent(createTouchRowResizeMouseEvent("mousemove", touch))
}

function handleRowTouchResizeEnd(event: TouchEvent): void {
  if (activeTouchRowResizeId == null || typeof window === "undefined") {
    activeTouchRowResizeId = null
    return
  }
  const touch = readTouchAt(event.changedTouches, activeTouchRowResizeId)
  activeTouchRowResizeId = null
  if (!touch) {
    return
  }
  window.dispatchEvent(createTouchRowResizeMouseEvent("mouseup", touch))
}

function emitRenderWindowTelemetry(): void {
  if (!props.perfTraceEnabled) {
    return
  }
  const rowCount = props.pane.displayRows.length
  const pinnedColumnCount = props.pane.columns.length
  const indexColumnCount = props.pane.showIndexColumn ? 1 : 0
  recordDataGridPerfSample({
    scope: "stageRenderWindow",
    ts: resolveDataGridPerfNow(),
    totalMs: 0,
    surface: props.pane.side === "left" ? "pinned-left" : "pinned-right",
    rowCount,
    centerColumnCount: 0,
    pinnedColumnCount,
    cellSurfaceCount: rowCount * (pinnedColumnCount + indexColumnCount),
    rowNodeCount: rowCount,
    cellNodeCount: rowCount * (pinnedColumnCount + indexColumnCount),
    placeholderRowCount: props.pane.displayRows.filter(row => (row as { __placeholder?: boolean }).__placeholder === true).length,
    topSpacerHeight: props.pane.topSpacerHeight ?? viewport.value.topSpacerHeight,
    bottomSpacerHeight: props.pane.bottomSpacerHeight ?? viewport.value.bottomSpacerHeight,
    selectionSegmentCount: props.pane.selectionOverlaySegments.length + props.pane.selectionSeamOverlaySegments.length,
    fillPreviewSegmentCount: props.pane.fillPreviewOverlaySegments.length + props.pane.fillPreviewSeamOverlaySegments.length,
    movePreviewSegmentCount: props.pane.movePreviewOverlaySegments.length + props.pane.movePreviewSeamOverlaySegments.length,
    overlayLaneCount: (props.pane.overlayLanes?.length ?? 0) + (props.pane.seamOverlayLanes?.length ?? 0),
  })
}

watch(
  () => {
    if (!props.perfTraceEnabled) {
      return null
    }
    return [
      props.pane.side,
      props.pane.displayRows.length,
      resolveRowWindowSignature(props.pane.displayRows),
      resolveColumnWindowSignature(props.pane.columns),
      String(props.pane.showIndexColumn),
      String(props.pane.topSpacerHeight ?? viewport.value.topSpacerHeight),
      String(props.pane.bottomSpacerHeight ?? viewport.value.bottomSpacerHeight),
      String(props.pane.selectionOverlaySegments.length),
      String(props.pane.selectionSeamOverlaySegments.length),
      String(props.pane.fillPreviewOverlaySegments.length),
      String(props.pane.fillPreviewSeamOverlaySegments.length),
      String(props.pane.movePreviewOverlaySegments.length),
      String(props.pane.movePreviewSeamOverlaySegments.length),
      String(props.pane.overlayLanes?.length ?? 0),
      String(props.pane.seamOverlayLanes?.length ?? 0),
    ].join("|")
  },
  (signature) => {
    if (signature != null) {
      emitRenderWindowTelemetry()
    }
  },
  { immediate: true },
)
</script>
