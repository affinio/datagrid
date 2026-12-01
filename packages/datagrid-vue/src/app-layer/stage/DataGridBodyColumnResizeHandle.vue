<template>
  <div
    class="col-resize col-resize--body"
    role="separator"
    aria-orientation="vertical"
    :aria-label="`Resize ${columnLabel} column`"
    :aria-valuemin="minWidth"
    :aria-valuemax="maxWidth"
    :aria-valuenow="width"
    :data-datagrid-body-column-resize="columnKey"
    tabindex="0"
    @mousedown.stop="handleMouseDown"
    @click.stop
    @keydown.stop="handleKeydown"
    @touchstart.stop.passive="handleTouchStart"
    @touchmove.stop.prevent="handleTouchMove"
    @touchend.stop="handleTouchEnd"
    @touchcancel.stop="handleTouchEnd"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount } from "vue"

const props = defineProps<{
  columnKey: string
  columnLabel: string
  width: number
  minWidth: number
  maxWidth: number
  startResize: (event: MouseEvent, columnKey: string) => void
  resizeByKeyboard: (columnKey: string, direction: -1 | 1) => boolean
}>()

let activeTouchId: number | null = null

function createTouchMouseEvent(type: "mousedown" | "mousemove" | "mouseup", touch: Touch): MouseEvent {
  return new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX: touch.clientX,
    clientY: touch.clientY,
  })
}

function findTouch(touches: TouchList, identifier: number): Touch | null {
  for (let index = 0; index < touches.length; index += 1) {
    const touch = touches.item(index)
    if (touch?.identifier === identifier) return touch
  }
  return null
}

function handleMouseDown(event: MouseEvent): void {
  const target = event.currentTarget
  if (target instanceof HTMLElement) target.focus({ preventScroll: true })
  props.startResize(event, props.columnKey)
}

function handleTouchStart(event: TouchEvent): void {
  if (event.touches.length !== 1) return
  const touch = event.touches.item(0)
  if (!touch) return
  activeTouchId = touch.identifier
  props.startResize(createTouchMouseEvent("mousedown", touch), props.columnKey)
}

function handleTouchMove(event: TouchEvent): void {
  if (activeTouchId == null) return
  const touch = findTouch(event.touches, activeTouchId)
  if (touch) window.dispatchEvent(createTouchMouseEvent("mousemove", touch))
}

function handleTouchEnd(event: TouchEvent): void {
  if (activeTouchId == null) return
  const touch = findTouch(event.changedTouches, activeTouchId)
  activeTouchId = null
  if (touch) window.dispatchEvent(createTouchMouseEvent("mouseup", touch))
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
  event.preventDefault()
  props.resizeByKeyboard(props.columnKey, event.key === "ArrowRight" ? 1 : -1)
}

onBeforeUnmount(() => {
  if (activeTouchId != null) {
    activeTouchId = null
    window.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }))
  }
})
</script>
