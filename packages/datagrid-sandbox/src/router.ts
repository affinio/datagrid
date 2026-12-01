import { createRouter, createWebHistory } from "vue-router"
import CoreGridCard from "./components/CoreGridCard.vue"
import AnalyticsChartsDemo from "./features/charts/AnalyticsChartsDemo.vue"
import ChartsDemo from "./features/charts/ChartsDemo.vue"
import ShowcaseLanding from "./components/ShowcaseLanding.vue"
import VueCellRendererGridCard from "./components/VueCellRendererGridCard.vue"
import VueCellSelectionModeDemo from "./components/VueCellSelectionModeDemo.vue"
import VueColumnSelectionGridCard from "./components/VueColumnSelectionGridCard.vue"
import VueFormulaGridCard from "./components/VueFormulaGridCard.vue"
import VueGridCard from "./components/VueGridCard.vue"
import VueRowSelectionInteractionGridCard from "./components/VueRowSelectionInteractionGridCard.vue"
import VueServerDataSourceGridCard from "./components/VueServerDataSourceGridCard.vue"
import VueShellGridCard from "./components/VueShellGridCard.vue"
import VueSpreadsheetWorkbookCard from "./components/VueSpreadsheetWorkbookCard.vue"
import VueTypedFacadeGridCard from "./components/VueTypedFacadeGridCard.vue"
import ThemeCanvasGridFixture from "./components/ThemeCanvasGridFixture.vue"
import DataGridHeightFixture from "./components/DataGridHeightFixture.vue"
import DataGridSizingModesFixture from "./components/DataGridSizingModesFixture.vue"
import DataGridViewportEmptyStateFixture from "./components/DataGridViewportEmptyStateFixture.vue"
import DataGridSelectionChangeFixture from "./components/DataGridSelectionChangeFixture.vue"
import DataGridBodyResizeFixture from "./components/DataGridBodyResizeFixture.vue"
import StatePersistenceDemo from "./components/StatePersistenceDemo.vue"
import ColumnFlexStressDemo from "./components/ColumnFlexStressDemo.vue"
import WorldMapDemo from "./features/world-map/WorldMapDemo.vue"

const routes = [
  { path: "/vue/state-persistence", component: StatePersistenceDemo },
  {
    path: "/",
    redirect: "/vue/base-grid",
  },
  {
    path: "/showcase",
    component: ShowcaseLanding,
  },
  {
    path: "/vue/base-grid",
    component: VueGridCard,
    props: { title: "Vue: Base Grid (Adapter)", mode: "base" },
  },
  {
    path: "/vue/grouped-header-grid",
    component: VueGridCard,
    props: { title: "Vue: Grouped Header Resize Check", mode: "base", groupedHeaderShowcase: true },
  },
  {
    path: "/vue/theme-canvas-grid",
    component: ThemeCanvasGridFixture,
  },
  {
    path: "/vue/selection-change-contract",
    component: DataGridSelectionChangeFixture,
  },
  {
    path: "/vue/body-resize-contract",
    component: DataGridBodyResizeFixture,
  },
  {
    path: "/vue/height-sizing-grid",
    component: DataGridHeightFixture,
  },
  {
    path: "/vue/height-sizing-modes",
    component: DataGridSizingModesFixture,
  },
  {
    path: "/vue/empty-state-viewport/:pinMode",
    component: DataGridViewportEmptyStateFixture,
  },
  {
    path: "/vue/column-flex-stress",
    component: ColumnFlexStressDemo,
  },
  {
    path: "/vue/tree-grid",
    component: VueGridCard,
    props: { title: "Vue: Tree Grid", mode: "tree" },
  },
  {
    path: "/vue/pivot-grid",
    component: VueGridCard,
    props: { title: "Vue: Pivot Grid", mode: "pivot" },
  },
  {
    path: "/vue/worker-grid",
    component: VueGridCard,
    props: { title: "Vue: Worker Grid", mode: "worker" },
  },
  {
    path: "/vue/server-data-source-grid",
    component: VueServerDataSourceGridCard,
    props: { title: "Vue: Server Data Source Grid" },
  },
  {
    path: "/vue/formula-grid",
    component: VueFormulaGridCard,
  },
  {
    path: "/vue/formula-export-workbench",
    component: VueFormulaGridCard,
  },
  {
    path: "/vue/cell-renderer-grid",
    component: VueCellRendererGridCard,
  },
  {
    path: "/vue/cell-selection-mode",
    component: VueCellSelectionModeDemo,
  },
  {
    path: "/vue/row-selection-grid",
    component: VueRowSelectionInteractionGridCard,
  },
  {
    path: "/vue/column-selection-grid",
    component: VueColumnSelectionGridCard,
  },
  {
    path: "/vue/typed-facade-grid",
    component: VueTypedFacadeGridCard,
  },
  {
    path: "/vue/spreadsheet-workbook",
    component: VueSpreadsheetWorkbookCard,
  },
  {
    path: "/vue/world-map",
    component: WorldMapDemo,
  },
  {
    path: "/vue/charts",
    component: ChartsDemo,
  },
  {
    path: "/vue/analytics-charts",
    component: AnalyticsChartsDemo,
  },
  {
    path: "/vue/base-grid-factory",
    redirect: "/vue/shell/base-grid",
  },
  {
    path: "/vue/shell/base-grid",
    component: VueShellGridCard,
    props: { title: "Vue: Base Grid (Sugar)", mode: "base" },
  },
  {
    path: "/vue/shell/grouped-grid",
    component: VueShellGridCard,
    props: {
      title: "Vue: Grouped Grid (Sugar)",
      mode: "base",
      groupedShowcase: true,
    },
  },
  {
    path: "/vue/shell/gantt-grid",
    component: VueShellGridCard,
    props: {
      title: "Vue: Enterprise Gantt Showcase",
      mode: "base",
      initialViewMode: "gantt",
      ganttShowcase: true,
    },
  },
  {
    path: "/vue/shell/timesheet-grid",
    component: VueShellGridCard,
    props: {
      title: "Vue: Timesheet Grid (Sugar)",
      mode: "base",
      timesheetShowcase: true,
    },
  },
  {
    path: "/vue/shell/tree-grid",
    component: VueShellGridCard,
    props: { title: "Vue: Tree Grid (Sugar)", mode: "tree" },
  },
  {
    path: "/vue/shell/pivot-grid",
    component: VueShellGridCard,
    props: { title: "Vue: Pivot Grid (Sugar)", mode: "pivot" },
  },
  {
    path: "/core/base-grid",
    component: CoreGridCard,
    props: { title: "Core: Base Grid (Direct API)" },
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})
