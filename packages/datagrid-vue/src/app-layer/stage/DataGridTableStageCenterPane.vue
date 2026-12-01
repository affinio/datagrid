<template>
  <div
    :ref="captureOuterViewportRef"
    :class="resolvedViewportClass"
    :role="innerHorizontalScrollport ? undefined : 'grid'"
    :aria-rowcount="innerHorizontalScrollport ? undefined : gridAriaRowCount"
    :aria-colcount="innerHorizontalScrollport ? undefined : gridAriaColumnCount"
    :aria-multiselectable="innerHorizontalScrollport ? undefined : 'true'"
    :tabindex="innerHorizontalScrollport ? undefined : viewportTabIndex"
    @scroll.passive="handleOuterScroll"
    @wheel="handleOuterWheel"
    @contextmenu="handleOuterContextMenu"
    @keydown.stop="handleOuterKeydown"
  >
    <slot name="chrome" />
    <div
      :ref="captureInnerHorizontalScrollportRef"
      :class="centerHorizontalScrollportClass"
      :data-datagrid-scroll-owner="innerHorizontalScrollport ? 'center-horizontal' : undefined"
      :role="undefined"
      :aria-rowcount="undefined"
      :aria-colcount="undefined"
      :aria-multiselectable="undefined"
      @wheel="handleInnerWheel"
      @contextmenu="handleInnerContextMenu"
      @keydown.stop="handleInnerKeydown"
    >
      <div :ref="contentRef ?? undefined" class="grid-body-content" :style="layout.gridContentStyle">
        <slot name="content-chrome" />
        <div
          v-if="emptyState && emptyStateAlignment === 'content'"
          class="grid-row grid-row--empty-state"
          role="row"
          aria-rowindex="1"
          :style="layout.mainTrackStyle"
        >
          <div
            class="grid-empty-state-cell"
            role="gridcell"
            :aria-colspan="Math.max(1, gridAriaColumnCount)"
          >
            <div class="datagrid-empty-state" role="status" aria-live="polite" aria-atomic="true">
              <slot name="empty-state" :state="emptyState">
                <span>
                  {{ emptyState.reason === "filtered" ? "No rows match the current filters." : "No rows to display." }}
                </span>
              </slot>
            </div>
          </div>
        </div>
      <div v-if="topSpacerHeight > 0" class="grid-spacer" :style="{ height: `${topSpacerHeight}px` }" />
      <div
        v-for="{ row, rowOffset, viewportRowOffset, absoluteRowIndex, isSticky, isStickySource } in renderedBodyRowSlots"
        :key="resolveBodyRowKey(row, rowOffset, isSticky)"
        class="grid-row"
        role="row"
        :class="[rows.rowClass(row), renderApi.rowStateClasses(row, rowOffset), { 'grid-row--autosize-probe': rows.isRowAutosizeProbe(row, viewportRowOffset), 'grid-row--sticky-top': isSticky, 'grid-row--sticky-source-hidden': isStickySource }]"
        :style="[rows.rowStyle(row, viewportRowOffset), layout.mainTrackStyle, isSticky ? stickyRow?.style : undefined]"
        :data-datagrid-row-layer="isSticky ? 'sticky-top' : 'body'"
        :data-row-index="absoluteRowIndex"
        :aria-rowindex="absoluteRowIndex + 1"
        :aria-expanded="renderApi.rowAriaExpanded(row)"
        :aria-label="renderApi.rowAriaLabel(row, rowOffset)"
        :aria-disabled="renderApi.rowAriaDisabled(row, rowOffset)"
        @click="renderApi.handleRowContainerClick(row)"
        @mouseenter="renderApi.setHoveredRow(row, rowOffset)"
      >
        <div
          v-if="leftColumnSpacerWidth > 0"
          class="grid-column-spacer"
          :style="renderApi.spacerStyle(leftColumnSpacerWidth)"
        />
        <div
          v-for="{ column, columnIndex } in renderedColumnSlots"
          :key="resolveBodyCellKey(row, column)"
          class="grid-cell"
          :class="[
            'datagrid-stage__cell',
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
          @mouseleave="renderApi.clearRangeMoveHandleHover"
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
            :content-key="resolveBodyCellContentKey(row, column)"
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
        <div
          v-if="rightColumnSpacerWidth > 0"
          class="grid-column-spacer"
          :style="renderApi.spacerStyle(rightColumnSpacerWidth)"
        />
      </div>
      <div v-if="bottomSpacerHeight > 0" class="grid-spacer" :style="{ height: `${bottomSpacerHeight}px` }" />
      <DataGridTableStageOverlayLayer
        :selection-segments="selectionOverlaySegments"
        :fill-preview-segments="fillPreviewOverlaySegments"
        :move-preview-segments="movePreviewOverlaySegments"
        :lanes="overlayLanes"
      />
      <DataGridTableStageOverlayLayer
        layer-class="grid-selection-overlay--sticky"
        :selection-segments="stickyRow?.selectionOverlaySegments?.center ?? []"
        :fill-preview-segments="[]"
        :move-preview-segments="[]"
      />
      </div>
      <div
        v-if="emptyState && emptyStateAlignment === 'viewport'"
        class="grid-row grid-row--empty-state grid-row--empty-state-viewport"
        role="row"
        aria-rowindex="1"
        :style="layout.gridContentStyle"
      >
        <div class="grid-empty-state-cell" role="gridcell" :aria-colspan="Math.max(1, gridAriaColumnCount)">
          <div
            class="datagrid-empty-state datagrid-empty-state--viewport"
            :style="viewportEmptyStateStyle"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <slot name="empty-state" :state="emptyState">
              <span>
                {{ emptyState.reason === "filtered" ? "No rows match the current filters." : "No rows to display." }}
              </span>
            </slot>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, toRefs, watch, type ComponentPublicInstance, type PropType } from "vue"
import DataGridCellComboboxEditor from "../overlays/DataGridCellComboboxEditor.vue"
import {
  recordDataGridPerfSample,
  resolveDataGridPerfNow,
} from "../perf/dataGridPerfTrace"
import DataGridCellContentRenderer from "./DataGridCellContentRenderer"
import DataGridBodyColumnResizeHandle from "./DataGridBodyColumnResizeHandle.vue"
import DataGridTableStageOverlayLayer from "./DataGridTableStageOverlayLayer.vue"
import {
  useDataGridTableStageColumnsSection,
  useDataGridTableStageEditingSection,
  useDataGridTableStageLayoutSection,
  useDataGridTableStageLayoutMode,
  useDataGridTableStageMode,
  useDataGridTableStageRowsSection,
  useDataGridTableStageSelectionSection,
  useDataGridTableStageViewportSection,
} from "./dataGridTableStageContext"
import type {
  DataGridTableStageBodyColumn,
  DataGridTableStageBodyRow,
  DataGridTableStageBodyRowKeyMode,
  DataGridTableStageCenterPaneRenderApi,
  DataGridTableStageOverlayLane,
  DataGridTableStageOverlaySegment,
} from "./dataGridTableStageBody.types"
import type {
  DataGridElementRefHandler,
  DataGridTableStageCenterPaneDiagnostics,
} from "./dataGridTableStage.types"
import type { DataGridEmptyStateAlignment, DataGridEmptyStateProps } from "../config/dataGridEmptyState"

const props = defineProps({
  viewportRef: {
    type: Function as PropType<DataGridElementRefHandler>,
    default: undefined,
  },
  contentRef: {
    type: Function as PropType<DataGridElementRefHandler>,
    default: undefined,
  },
  displayRows: {
    type: Array as PropType<readonly DataGridTableStageBodyRow[]>,
    required: true,
  },
  stickyRow: {
    type: Object as PropType<import("./dataGridTableStageBody.types").DataGridTableStageStickyRow | null>,
    default: null,
  },
  runtimeRevision: {
    type: [String, Number] as PropType<string | number | null>,
    default: null,
  },
  bodyRowsRevision: {
    type: [String, Number] as PropType<string | number | null>,
    default: null,
  },
  rowKeyMode: {
    type: String as PropType<DataGridTableStageBodyRowKeyMode>,
    default: "row",
  },
  columnResizeHandle: {
    type: String as PropType<"header" | "body-boundary">,
    default: "header",
  },
  topSpacerHeight: {
    type: Number,
    default: undefined,
  },
  bottomSpacerHeight: {
    type: Number,
    default: undefined,
  },
  viewportClass: {
    type: String,
    default: "grid-body-viewport table-wrap",
  },
  viewportTabIndex: {
    type: Number,
    default: 0,
  },
  innerHorizontalScrollport: {
    type: Boolean,
    default: false,
  },
  handleScroll: {
    type: Function as PropType<(event: Event) => void>,
    default: undefined,
  },
  handleWheel: {
    type: Function as PropType<(event: WheelEvent) => void>,
    default: undefined,
  },
  handleKeydown: {
    type: Function as PropType<(event: KeyboardEvent) => void>,
    default: undefined,
  },
  handleContextMenu: {
    type: Function as PropType<(event: MouseEvent) => void>,
    default: undefined,
  },
  selectionOverlaySegments: {
    type: Array as PropType<readonly DataGridTableStageOverlaySegment[]>,
    required: true,
  },
  fillPreviewOverlaySegments: {
    type: Array as PropType<readonly DataGridTableStageOverlaySegment[]>,
    required: true,
  },
  movePreviewOverlaySegments: {
    type: Array as PropType<readonly DataGridTableStageOverlaySegment[]>,
    required: true,
  },
  overlayLanes: {
    type: Array as PropType<readonly DataGridTableStageOverlayLane[]>,
    default: () => [],
  },
  emptyState: {
    type: Object as PropType<DataGridEmptyStateProps | null>,
    default: null,
  },
  emptyStateAlignment: {
    type: String as PropType<DataGridEmptyStateAlignment>,
    default: "content",
  },
  emptyStateViewportWidth: {
    type: Number,
    default: 0,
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
  perfTraceEnabled: {
    type: Boolean,
    default: false,
  },
  renderApi: {
    type: Object as PropType<DataGridTableStageCenterPaneRenderApi>,
    required: true,
  },
})

const mode = useDataGridTableStageMode<Record<string, unknown>>()
const layoutMode = useDataGridTableStageLayoutMode<Record<string, unknown>>()
const layout = useDataGridTableStageLayoutSection<Record<string, unknown>>()
const viewport = useDataGridTableStageViewportSection<Record<string, unknown>>()
const columns = useDataGridTableStageColumnsSection<Record<string, unknown>>()
const rows = useDataGridTableStageRowsSection<Record<string, unknown>>()
const selection = useDataGridTableStageSelectionSection<Record<string, unknown>>()
const editing = useDataGridTableStageEditingSection<Record<string, unknown>>()
const {
  displayRows,
  viewportClass,
  contentRef,
  selectionOverlaySegments,
  fillPreviewOverlaySegments,
  movePreviewOverlaySegments,
  overlayLanes,
  renderApi,
} = toRefs(props)


const topSpacerHeight = computed(() => props.topSpacerHeight ?? viewport.value.topSpacerHeight)
const bottomSpacerHeight = computed(() => props.bottomSpacerHeight ?? viewport.value.bottomSpacerHeight)
const viewportEmptyStateStyle = computed(() => ({
  "--datagrid-empty-state-viewport-width": props.emptyStateViewportWidth > 0
    ? `${props.emptyStateViewportWidth}px`
    : "100%",
}))
const handleScroll = computed(() => props.handleScroll ?? renderApi.value.handleCenterViewportScroll)
const handleWheel = computed(() => props.handleWheel ?? renderApi.value.handleBodyViewportWheel)
const handleKeydown = computed(() => props.handleKeydown ?? renderApi.value.handleViewportKeydown)
const handleContextMenu = computed(() => props.handleContextMenu)
const centerHorizontalScrollportClass = computed(() => [
  "grid-body-center-horizontal-scrollport",
  props.innerHorizontalScrollport ? "grid-body-center-horizontal-scrollport--scroll-owner table-wrap" : null,
])
let connectedInnerHorizontalScrollport: HTMLElement | null = null

function disconnectInnerHorizontalScrollport(): void {
  if (!connectedInnerHorizontalScrollport) {
    return
  }
  connectedInnerHorizontalScrollport.removeEventListener("scroll", handleInnerScroll)
  connectedInnerHorizontalScrollport = null
}

function connectInnerHorizontalScrollport(element: HTMLElement): void {
  if (connectedInnerHorizontalScrollport === element) {
    return
  }
  disconnectInnerHorizontalScrollport()
  connectedInnerHorizontalScrollport = element
  element.addEventListener("scroll", handleInnerScroll, { passive: true })
}

function captureOuterViewportRef(value: Element | ComponentPublicInstance | null): void {
  if (!props.innerHorizontalScrollport) {
    props.viewportRef?.(value)
  }
}

function captureInnerHorizontalScrollportRef(value: Element | ComponentPublicInstance | null): void {
  if (!props.innerHorizontalScrollport) {
    return
  }
  props.viewportRef?.(value)
  const element = value instanceof HTMLElement ? value : value && "$el" in value && value.$el instanceof HTMLElement ? value.$el : null
  if (element) {
    connectInnerHorizontalScrollport(element)
  }
  else {
    disconnectInnerHorizontalScrollport()
  }
}

onBeforeUnmount(() => {
  disconnectInnerHorizontalScrollport()
})

const resolvedViewportClass = computed(() => [
  viewportClass.value,
  layoutMode.value === "auto-height"
    ? "grid-body-viewport--layout-auto-height"
    : "grid-body-viewport--layout-fill",
])

function handleOuterScroll(event: Event): void {
  if (!props.innerHorizontalScrollport) {
    handleScroll.value(event)
  }
}

function handleOuterWheel(event: WheelEvent): void {
  if (!props.innerHorizontalScrollport) {
    handleWheel.value(event)
  }
}

function handleOuterContextMenu(event: MouseEvent): void {
  if (!props.innerHorizontalScrollport) {
    handleContextMenu.value?.(event)
  }
}

function handleOuterKeydown(event: KeyboardEvent): void {
  if (!props.innerHorizontalScrollport) {
    handleKeydown.value(event)
  }
}

function handleInnerScroll(event: Event): void {
  if (props.innerHorizontalScrollport) {
    handleScroll.value(event)
  }
}

function handleInnerWheel(event: WheelEvent): void {
  if (props.innerHorizontalScrollport) {
    handleWheel.value(event)
  }
}

function handleInnerContextMenu(event: MouseEvent): void {
  if (props.innerHorizontalScrollport) {
    handleContextMenu.value?.(event)
  }
}

function handleInnerKeydown(event: KeyboardEvent): void {
  if (props.innerHorizontalScrollport) {
    handleKeydown.value(event)
  }
}

const renderedCenterColumns = computed(() => columns.value.renderedColumns)
const leftColumnSpacerWidth = computed(() => viewport.value.leftColumnSpacerWidth)
const rightColumnSpacerWidth = computed(() => viewport.value.rightColumnSpacerWidth)
const renderedColumnSlots = computed(() => renderedCenterColumns.value.map(column => ({
  column,
  columnIndex: renderApi.value.columnIndexByKey(column.key),
})))
function isBodyColumnResizeHandleVisible(column: DataGridTableStageBodyColumn, columnIndex: number): boolean {
  return props.columnResizeHandle === "body-boundary"
    && column.column.meta?.isSystem !== true
    && columnIndex < columns.value.visibleColumns.length - 1
}
const renderedBodyRowSlots = computed(() => {
  const stickyIndex = props.stickyRow?.placement.sourceIndex
  const slots = displayRows.value.map((row, rowOffset) => {
    const absoluteRowIndex = renderApi.value.absoluteRowIndex(row, rowOffset)
    return {
      row,
      rowOffset,
      viewportRowOffset: renderApi.value.viewportRowOffset(row, rowOffset),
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
      viewportRowOffset: renderApi.value.viewportRowOffset(sticky.row, rowOffset),
      absoluteRowIndex: sticky.placement.sourceIndex,
      isSticky: true,
      isStickySource: false,
    })
  }
  return slots
})
const renderedColumnWindowSignature = computed(() => (
  renderedCenterColumns.value.map(column => String(column.key)).join("|")
))

function resolveBodyRowKey(row: DataGridTableStageBodyRow, rowOffset: number, isSticky = false): string {
  if (isSticky) return `sticky-${String(row.rowId)}`
  if (props.rowKeyMode !== "recycled") {
    return String(row.rowId)
  }
  return `recycled-row-${rowOffset}`
}

function resolveBodyCellKey(row: DataGridTableStageBodyRow, column: DataGridTableStageBodyColumn): string {
  if (props.rowKeyMode !== "recycled") {
    return `${String(row.rowId)}-${column.key}`
  }
  return String(column.key)
}

function hasAuthoredCellContentRenderer(row: DataGridTableStageBodyRow, column: DataGridTableStageBodyColumn): boolean {
  return typeof column.column.cellRenderer === "function"
    || (row.kind === "group" && typeof column.column.groupCellRenderer === "function")
}

function resolveBodyCellContentKey(row: DataGridTableStageBodyRow, column: DataGridTableStageBodyColumn): string | undefined {
  if (props.rowKeyMode !== "recycled" || !hasAuthoredCellContentRenderer(row, column)) {
    return undefined
  }
  return `${String(row.rowId)}-${column.key}`
}

function resolveRowWindowSignature(rows: readonly DataGridTableStageBodyRow[]): string {
  const rowCount = rows.length
  const firstRow = rows[0]
  const lastRow = rowCount > 0 ? rows[rowCount - 1] : null
  return `${rowCount}:${String(firstRow?.rowId ?? "none")}:${String(lastRow?.rowId ?? "none")}`
}

const gridAriaRowCount = computed(() => Math.max(
  0,
  selection.value.totalRowCount ?? viewport.value.virtualRowTotal ?? displayRows.value.length,
))
const gridAriaColumnCount = computed(() => Math.max(0, columns.value.visibleColumns.length))

type CenterPaneDebugJson = {
  rowsLength: number
  renderedViewport: {
    start: number | null
    end: number | null
  }
  firstFive: readonly {
    index: number
    id: string
    keys: readonly string[]
    regionCandidates: {
      dataRegion: string | null
      rowRegion: string | null
      displayValue: string | null
      renderedValue: string | null
    }
  }[]
  row1: {
    exists: boolean
    id: string | null
    keys: readonly string[]
    summary: {
      index: number | null
      kind: string | null
      dataKeys: readonly string[]
      dataRegion: string | null
      rowRegion: string | null
    } | null
    regionCandidates: {
      dataRegion: string | null
      rowRegion: string | null
      displayValue: string | null
      renderedValue: string | null
    } | null
  }
  sampleRenderedValue: string | null
  displayRowsRecomputeCount: number
  centerPaneRuntimeRevision: string | number | null
  centerPaneBodyRowsRevision: string | number | null
}

function buildJsonSafeRowDebug(row: DataGridTableStageBodyRow, rowOffset: number): CenterPaneDebugJson["firstFive"][number] {
  const raw = row as unknown as Record<string, unknown>
  const data = row.kind === "group" ? null : (row.data as Record<string, unknown>)
  const regionColumn = columns.value.renderedColumns.find(column => column.key === "region") ?? columns.value.renderedColumns[4] ?? null
  const displayValue = row.kind === "group" || !regionColumn ? null : renderApi.value.readResolvedDisplayCell(row, regionColumn)
  const renderedValue = row.kind === "group" || !regionColumn ? null : renderApi.value.renderResolvedCellContent(row, rowOffset, regionColumn, renderApi.value.columnIndexByKey(regionColumn.key))
  return {
    index: renderApi.value.absoluteRowIndex(row, rowOffset),
    id: String(raw.rowId ?? raw.id ?? "none"),
    keys: Object.keys(raw).slice(0, 16),
    regionCandidates: {
      dataRegion: data ? String(data.region ?? "none") : null,
      rowRegion: String((raw.row as Record<string, unknown> | undefined)?.region ?? "none"),
      displayValue: displayValue == null ? null : String(displayValue),
      renderedValue: renderedValue == null ? null : typeof renderedValue === "string" ? renderedValue : String(renderedValue),
    },
  }
}

function emitBodyDiagnostics(): void {
  if (!props.reportCenterPaneDiagnostics) {
    return
  }
  const rows = displayRows.value
  const row1 = rows[1] ?? null
  const firstFive = rows.slice(0, 5).map((row, rowOffset) => buildJsonSafeRowDebug(row, rowOffset))
  const row1Raw = row1 ? (row1 as unknown as Record<string, unknown>) : null
  const row1Node = row1Raw ? (row1Raw.row as Record<string, unknown> | undefined) : undefined
  const row1RegionColumn = columns.value.renderedColumns.find(column => column.key === "region") ?? columns.value.renderedColumns[4] ?? null
  const row1DisplayValue = row1 && row1.kind !== "group" && row1RegionColumn
    ? renderApi.value.readResolvedDisplayCell(row1, row1RegionColumn)
    : null
  const row1RenderedValue = row1 && row1.kind !== "group" && row1RegionColumn
    ? renderApi.value.renderResolvedCellContent(row1, 1, row1RegionColumn, renderApi.value.columnIndexByKey(row1RegionColumn.key))
    : null
  const row1Debug = row1
    ? {
        exists: true,
        id: String(row1Raw?.rowId ?? row1Raw?.id ?? "none"),
        keys: Object.keys(row1Raw ?? {}).slice(0, 16),
        summary: {
          index: renderApi.value.absoluteRowIndex(row1, 1),
          kind: String(row1.kind),
          dataKeys: row1.kind === "group" ? [] : Object.keys(row1.data as Record<string, unknown>).slice(0, 8),
          dataRegion: row1.kind === "group" ? null : String((row1.data as Record<string, unknown>).region ?? "none"),
          rowRegion: row1Node ? String(row1Node.region ?? "none") : null,
        },
        regionCandidates: {
          dataRegion: row1.kind === "group" ? null : String((row1.data as Record<string, unknown>).region ?? "none"),
          rowRegion: row1Node ? String(row1Node.region ?? "none") : null,
          displayValue: row1DisplayValue == null ? null : String(row1DisplayValue),
          renderedValue: row1RenderedValue == null ? null : typeof row1RenderedValue === "string" ? row1RenderedValue : String(row1RenderedValue),
        },
      }
    : {
        exists: false,
        id: null,
        keys: [],
        summary: null,
        regionCandidates: null,
      }
  const debug: CenterPaneDebugJson = {
    rowsLength: rows.length,
    renderedViewport: {
      start: rows[0] ? renderApi.value.absoluteRowIndex(rows[0], 0) : null,
      end: rows.length > 0 ? renderApi.value.absoluteRowIndex(rows[rows.length - 1]!, rows.length - 1) : null,
    },
    firstFive,
    row1: row1Debug,
    sampleRenderedValue: row1Debug.regionCandidates?.displayValue ?? row1Debug.regionCandidates?.renderedValue ?? null,
    displayRowsRecomputeCount: Number(props.bodyRowsRevision ?? 0),
    centerPaneRuntimeRevision: props.runtimeRevision,
    centerPaneBodyRowsRevision: props.bodyRowsRevision,
  }
  props.reportCenterPaneDiagnostics?.({
    debugJson: JSON.stringify(debug),
    renderedViewport: debug.renderedViewport.start != null && debug.renderedViewport.end != null
      ? { start: debug.renderedViewport.start, end: debug.renderedViewport.end }
      : null,
    displayRowsRecomputeCount: Number(props.bodyRowsRevision ?? 0),
    centerPaneRuntimeRevision: props.runtimeRevision,
    centerPaneBodyRowsRevision: props.bodyRowsRevision,
  })
}

function emitRenderWindowTelemetry(): void {
  if (!props.perfTraceEnabled) {
    return
  }
  const rowCount = displayRows.value.length
  const centerColumnCount = columns.value.renderedColumns.length
  recordDataGridPerfSample({
    scope: "stageRenderWindow",
    ts: resolveDataGridPerfNow(),
    totalMs: 0,
    surface: "center",
    rowCount,
    centerColumnCount,
    pinnedColumnCount: 0,
    cellSurfaceCount: rowCount * centerColumnCount,
    rowNodeCount: rowCount,
    cellNodeCount: rowCount * centerColumnCount,
    placeholderRowCount: displayRows.value.filter(row => (row as { __placeholder?: boolean }).__placeholder === true).length,
    topSpacerHeight: topSpacerHeight.value,
    bottomSpacerHeight: bottomSpacerHeight.value,
    leftColumnSpacerWidth: viewport.value.leftColumnSpacerWidth,
    rightColumnSpacerWidth: viewport.value.rightColumnSpacerWidth,
    selectionSegmentCount: props.selectionOverlaySegments.length,
    fillPreviewSegmentCount: props.fillPreviewOverlaySegments.length,
    movePreviewSegmentCount: props.movePreviewOverlaySegments.length,
    overlayLaneCount: props.overlayLanes.length,
  })
}

onMounted(() => {
  if (props.reportCenterPaneDiagnostics) {
    props.reportCenterPaneDiagnostics({ mounted: true })
    emitBodyDiagnostics()
  }
})

watch(
  () => {
    if (!props.reportCenterPaneDiagnostics) {
      return null
    }
    return [
      displayRows.value.length,
      displayRows.value.map((row) => {
        const data = row.kind === "group" ? null : row.data as Record<string, unknown>
        return `${String(row.rowId)}:${String(data?.region ?? "")}`
      }).join("|"),
      columns.value.renderedColumns.map(column => String(column.key)).join("|"),
      String(props.runtimeRevision ?? "none"),
      String(props.bodyRowsRevision ?? "none"),
    ].join("|")
  },
  (signature) => {
    if (signature != null) {
      emitBodyDiagnostics()
    }
  },
  { immediate: true },
)

watch(
  () => {
    if (!props.perfTraceEnabled) {
      return null
    }
    return [
      displayRows.value.length,
      resolveRowWindowSignature(displayRows.value),
      renderedColumnWindowSignature.value,
      String(props.runtimeRevision ?? "none"),
      String(props.bodyRowsRevision ?? "none"),
      String(topSpacerHeight.value),
      String(bottomSpacerHeight.value),
      String(viewport.value.leftColumnSpacerWidth),
      String(viewport.value.rightColumnSpacerWidth),
      String(props.selectionOverlaySegments.length),
      String(props.fillPreviewOverlaySegments.length),
      String(props.movePreviewOverlaySegments.length),
      String(props.overlayLanes.length),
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
