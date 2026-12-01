<template>
  <main class="selection-change-fixture">
    <DataGrid
      data-testid="selection-change-grid"
      :rows="rows"
      :columns="columns"
      :enable-cell-selection="true"
      :row-selection="false"
      :show-row-index="false"
      @selection-change="recordSelectionChange"
    />
    <output data-testid="selection-change-events">{{ JSON.stringify(events) }}</output>
  </main>
</template>

<script setup lang="ts">
import { ref } from "vue"
import { DataGrid } from "@affino/datagrid-vue"
import type { DataGridApiSelectionChangedEvent } from "@affino/datagrid-vue"

const rows = [
  { rowId: "port-1", matchingKey: 1 },
  { rowId: "port-2", matchingKey: 2 },
]
const columns = [{ key: "matchingKey", field: "matchingKey", label: "Matching key" }]
const events = ref<Array<{ activeRowId: string | number | null }>>([])

function recordSelectionChange(event: DataGridApiSelectionChangedEvent): void {
  events.value.push({ activeRowId: event.snapshot?.activeCell?.rowId ?? null })
}
</script>

<style scoped>
.selection-change-fixture {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  height: 520px;
  padding: 12px;
}
</style>
