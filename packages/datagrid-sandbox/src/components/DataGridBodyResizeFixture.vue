<template>
  <main class="body-resize-fixture">
    <DataGrid
      data-testid="body-resize-grid"
      :rows="rows"
      :columns="columns"
      :column-widths="columnWidths"
      :show-header="false"
      column-resize-handle="body-boundary"
      :row-selection="false"
      :show-row-index="false"
      layout-mode="fill"
      @update:column-widths="handleColumnWidths"
    />
    <output data-testid="body-resize-widths">{{ JSON.stringify(columnWidths) }}</output>
    <output data-testid="body-resize-updates">{{ widthUpdateCount }}</output>
  </main>
</template>

<script setup lang="ts">
import { ref } from "vue"
import { DataGrid } from "@affino/datagrid-vue"

const rows = Array.from({ length: 160 }, (_, index) => ({
  rowId: `resize-row-${index}`,
  first: `First ${index}`,
  second: `Second ${index}`,
}))
const columns = [
  { key: "first", field: "first", label: "First", minWidth: 120 },
  { key: "second", field: "second", label: "Second", minWidth: 120 },
]
const columnWidths = ref<Readonly<Record<string, number | null>>>({ first: 180, second: 180 })
const widthUpdateCount = ref(0)

function handleColumnWidths(next: Readonly<Record<string, number | null>>): void {
  columnWidths.value = next
  widthUpdateCount.value += 1
}
</script>

<style scoped>
.body-resize-fixture {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto auto;
  gap: 4px;
  width: min(760px, 100vw);
  height: 520px;
  padding: 12px;
}
</style>
