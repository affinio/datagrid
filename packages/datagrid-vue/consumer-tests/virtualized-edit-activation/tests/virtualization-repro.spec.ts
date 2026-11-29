import { expect, test } from '@playwright/test'

test('virtual scroll preserves row-0 double-click editor targeting', async ({ page }, testInfo) => {
  const browserErrors: string[] = []
  let pageCrashed = false
  page.on('pageerror', (error) => browserErrors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text())
  })
  page.on('crash', () => (pageCrashed = true))

  await page.goto('/')
  const grid = page.getByRole('grid')
  await expect(grid).toBeVisible()
  const gridRoot = await grid.elementHandle()
  await page.evaluate(() => {
    window.__affinoRepro.initialApi = window.__affinoRepro.getApi()
    document.addEventListener(
      'pointerdown',
      (event) => {
        const cell = (event.target as Element | null)?.closest<HTMLElement>(
          '.datagrid-stage__cell[data-row-id][data-column-key]',
        )
        window.__affinoRepro.pointerEvents.push({
          type: 'pointerdown',
          rowId: cell?.dataset.rowId ?? null,
          columnKey: cell?.dataset.columnKey ?? null,
        })
      },
      { capture: true },
    )
  })

  const rowZeroCheckbox = grid.getByRole('checkbox').first()
  await rowZeroCheckbox.click()
  await expect
    .poll(() => page.evaluate(() => window.__affinoRepro.selection?.selectedRows.length ?? 0))
    .toBe(1)
  await expect
    .poll(() => page.evaluate(() => window.__affinoRepro.selection?.selectedRows[0]))
    .toBe('row-0')

  const firstCell = grid.locator('.datagrid-stage__cell[data-column-key="field_0"][data-row-id="row-0"]')
  await expect(firstCell).toBeVisible()
  await firstCell.dblclick()
  await page.keyboard.insertText('123')
  await page.keyboard.press('Enter')
  await expect(firstCell).toHaveText('123')

  const bounds = await grid.boundingBox()
  expect(bounds).not.toBeNull()
  await page.mouse.move(bounds!.x + bounds!.width / 2, bounds!.y + bounds!.height / 2)
  const scrollToLastStartedAt = performance.now()
  await page.mouse.wheel(0, 5_000)
  const lastCell = grid.locator(
    '.datagrid-stage__cell[data-column-key="field_0"][data-row-id="row-99"]',
  )
  await expect
    .poll(() =>
      lastCell.evaluate((cell) => {
        const viewport = cell.closest('[role="grid"]')!.getBoundingClientRect()
        const rect = cell.getBoundingClientRect()
        return rect.top >= viewport.top && rect.bottom <= viewport.bottom
      }),
    )
    .toBe(true)
  const scrollToLastLatencyMs = performance.now() - scrollToLastStartedAt
  await expect
    .poll(() => page.evaluate(() => window.__affinoRepro.selection?.selectedRows[0]))
    .toBe('row-0')

  const scrollBackStartedAt = performance.now()
  await page.mouse.wheel(0, -5_000)
  await expect
    .poll(() =>
      firstCell.evaluate((cell) => {
        const viewport = cell.closest('[role="grid"]')!.getBoundingClientRect()
        const rect = cell.getBoundingClientRect()
        return rect.top >= viewport.top && rect.bottom <= viewport.bottom
      }),
    )
    .toBe(true)
  const scrollBackLatencyMs = performance.now() - scrollBackStartedAt

  const pointerEventStart = await page.evaluate(
    () => window.__affinoRepro.pointerEvents.length,
  )
  const renderedCell = await firstCell.evaluate((cell) => ({
    rowId: cell.getAttribute('data-row-id'),
    columnKey: cell.getAttribute('data-column-key'),
    rowIndex: cell.getAttribute('data-row-index'),
    bounds: (() => {
      const rect = cell.getBoundingClientRect()
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    })(),
  }))
  const scrollingBeforeEdit = await page.locator('.grid-stage').evaluate((element) => element.classList.contains('grid-stage--scrolling'))
  expect(scrollingBeforeEdit).toBe(true)
  const editorActivationStartedAt = performance.now()
  await firstCell.dblclick()
  const editor = grid.locator('.cell-editor-input')
  await expect(editor).toBeVisible()
  const editorActivationLatencyMs = performance.now() - editorActivationStartedAt
  await expect(editor).toBeFocused()
  const editorTarget = await editor.evaluate((input) => {
    const cell = input.closest<HTMLElement>('.datagrid-stage__cell[data-row-id][data-column-key]')
    return { rowId: cell?.dataset.rowId, columnKey: cell?.dataset.columnKey }
  })
  expect(editorTarget).toEqual({ rowId: 'row-0', columnKey: 'field_0' })
  const focusedDuringEdit = await page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null
    const activeCell = active?.closest<HTMLElement>('.datagrid-stage__cell[data-row-id][data-column-key]')
    const api = window.__affinoRepro.getApi() as any
    return { apiKeys: api ? Object.keys(api) : [], cellSelection: api?.selection?.getSnapshot?.() ?? null, rowSelection: api?.rowSelection?.getSnapshot?.() ?? null, rowId: activeCell?.dataset.rowId ?? null, columnKey: activeCell?.dataset.columnKey ?? null, rowIndex: activeCell?.dataset.rowIndex ?? null, tag: active?.tagName ?? null, value: active instanceof HTMLInputElement ? active.value : null, editors: [...document.querySelectorAll('.cell-editor-input')].map((el) => ({ tag: el.tagName, row: el.closest('[data-row-id]')?.getAttribute('data-row-id'), col: el.closest('[data-column-key]')?.getAttribute('data-column-key'), value: (el as HTMLInputElement).value })), editingClasses: [...document.querySelectorAll('.datagrid-stage__cell--editing')].map((el) => ({ row: (el as HTMLElement).dataset.rowId, col: (el as HTMLElement).dataset.columnKey })) }
  })
  for (let index = 0; index < 6; index += 1) await page.keyboard.press('Backspace')
  await expect(editor).toHaveValue('')
  await page.keyboard.insertText('789')
  await expect(editor).toHaveValue('789')
  await page.keyboard.press('Enter')

  const observation = await page.evaluate(
    (pointerStart) => {
    const active = document.activeElement as HTMLElement | null
    const activeCell = active?.closest<HTMLElement>(
      '.datagrid-stage__cell[data-row-id][data-column-key]',
    )
    return {
      pointerEvents: window.__affinoRepro.pointerEvents.slice(pointerStart),
      focusedCell: {
        rowId: activeCell?.dataset.rowId ?? null,
        columnKey: activeCell?.dataset.columnKey ?? null,
        rowIndex: activeCell?.dataset.rowIndex ?? null,
      },
      rows: {
        row0: window.__affinoRepro.rows.find((row) => row.id === 'row-0'),
        row1: window.__affinoRepro.rows.find((row) => row.id === 'row-1'),
      },
      editEvents: window.__affinoRepro.editEvents,
      lifecycle: { ...window.__affinoRepro.diagnostics },
      controllerStable: window.__affinoRepro.initialApi === window.__affinoRepro.getApi(),
    }
    },
    pointerEventStart,
  )
  const gridRootStable = await page.evaluate(
    (initialGridRoot) => document.querySelector('[role="grid"]') === initialGridRoot,
    gridRoot,
  )

  const result = {
    renderedCell,
    ...observation,
    scrollingBeforeEdit,
    timings: { scrollToLastLatencyMs, scrollBackLatencyMs, editorActivationLatencyMs },
    focusedDuringEdit,
    gridRootStable,
    browserErrors,
    pageCrashed,
  }
  console.log('REPRO_OBSERVATION ' + JSON.stringify(result))
  await testInfo.attach('reproduction-observation.json', {
    body: JSON.stringify(result, null, 2),
    contentType: 'application/json',
  })
  await page.screenshot({ path: testInfo.outputPath('reproduction.png'), fullPage: true })

  expect(renderedCell).toMatchObject({ rowId: 'row-0', columnKey: 'field_0', rowIndex: '0' })
  expect(observation.rows.row0?.field_0).toBe(789)
  expect(observation.rows.row1?.field_0).toBe(1)
  expect(observation.editEvents).toHaveLength(2)
  expect(observation.editEvents.at(-1)).toMatchObject({ rowId: 'row-0', columnKey: 'field_0', oldValue: 123, newValue: 789 })
  expect(observation.lifecycle.mounts).toBe(1)
  expect(observation.lifecycle.unmounts).toBe(0)
  expect(observation.controllerStable).toBe(true)
  expect(gridRootStable).toBe(true)
  expect(browserErrors).toEqual([])
  expect(pageCrashed).toBe(false)
})
