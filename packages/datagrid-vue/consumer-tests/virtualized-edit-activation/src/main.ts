import { createApp, defineComponent, h, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue'
import { DataGrid, useDataGridRef, type DataGridAppColumnInput } from '@affino/datagrid-vue'
import type { DataGridRowSelectionSnapshot } from '@affino/datagrid-vue/headless'
import './styles.css'

export const columns: DataGridAppColumnInput[] = Array.from({ length: 10 }, (_, index) => ({
  key: `field_${index}`,
  label: `Field ${index}`,
  field: `field_${index}`,
  dataType: 'number',
  capabilities: { editable: true },
}))

type ReproRow = Record<string, unknown> & { id: string }

export const initialRows: ReproRow[] = Array.from({ length: 100 }, (_, rowIndex) => ({
  id: `row-${rowIndex}`,
  ...Object.fromEntries(columns.map((column, index) => [column.key, rowIndex + index])),
}))

export const viewport = { width: 900, height: 600 }
const clientRowModelOptions = { resolveRowId: (row: unknown) => (row as ReproRow).id }
const diagnostics = { mounts: 0, unmounts: 0, updates: 0, renders: 0 }

type EditEvent = {
  rowId: string | number
  columnKey: string
  oldValue: unknown
  newValue: unknown
}
type PointerIdentity = {
  type: string
  rowId: string | null
  columnKey: string | null
}
type ReproState = {
  diagnostics: typeof diagnostics
  getApi: () => object | null | undefined
  get rows(): readonly ReproRow[]
  get selection(): DataGridRowSelectionSnapshot | null
  get editEvents(): readonly EditEvent[]
  initialApi?: object | null
  pointerEvents: PointerIdentity[]
}

declare global {
  interface Window {
    __affinoRepro: ReproState
  }
}

const App = defineComponent({
  name: 'AffinoVirtualizationReproduction',
  setup() {
    const rowState = ref<ReproRow[]>(initialRows)
    const selection = ref<DataGridRowSelectionSnapshot | null>(null)
    const editEvents = ref<EditEvent[]>([])
    const grid = useDataGridRef<ReproRow>()

    onMounted(() => (diagnostics.mounts += 1))
    onBeforeUnmount(() => (diagnostics.unmounts += 1))
    onUpdated(() => (diagnostics.updates += 1))

    Object.assign(window, {
      __affinoRepro: {
        diagnostics,
        getApi: () => grid.value?.getApi(),
        get rows() {
          return rowState.value
        },
        get selection() {
          return selection.value
        },
        get editEvents() {
          return editEvents.value
        },
        pointerEvents: [],
      } satisfies ReproState,
    })

    return () => {
      diagnostics.renders += 1
      return h('main', { id: 'affino-repro' }, [
        h('div', { class: 'affino-repro__grid' }, [
          h(DataGrid, {
            ref: grid,
            rows: rowState.value,
            columns,
            clientRowModelOptions,
            virtualization: true,
            rowSelection: true,
            rowSelectionState: selection.value,
            'onUpdate:rowSelectionState': (value: DataGridRowSelectionSnapshot | null) => {
              selection.value = value
            },
            onCellEdit: (event: EditEvent) => {
              editEvents.value = [...editEvents.value, event]
              rowState.value = rowState.value.map((row) =>
                row.id === String(event.rowId)
                  ? { ...row, [event.columnKey]: Number(event.newValue) }
                  : row,
              )
            },
          }),
        ]),
      ])
    }
  },
})

createApp(App).mount('#app')
