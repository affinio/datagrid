import { execFileSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const workspace = resolve(fileURLToPath(new URL("..", import.meta.url)))
const fixtureSource = resolve(workspace, "packages/datagrid-vue/consumer-tests/virtualized-edit-activation")
const temporaryRoot = mkdtempSync(join(tmpdir(), "affino-packed-virtual-edit-"))
let passed = false
const measurements = []

try {
  const packed = Object.fromEntries(await Promise.all([
    ["@affino/datagrid-vue", "datagrid-vue"],
    ["@affino/datagrid-core", "datagrid-core"],
    ["@affino/datagrid-worker", "datagrid-worker"],
    ["@affino/datagrid-formula-engine", "datagrid-formula-engine"],
  ].map(async ([name, packageName]) => [name, pack(packageName)])))

  const consumer = join(temporaryRoot, "consumer")
  mkdirSync(consumer, { recursive: true })
  cpSync(fixtureSource, consumer, { recursive: true })
  const vueVersion = "3.5.45"
  writeFileSync(join(consumer, "package.json"), JSON.stringify({
    name: "affino-datagrid-virtualized-edit-activation-consumer",
    private: true,
    type: "module",
    dependencies: {
      ...Object.fromEntries(Object.entries(packed).map(([name, path]) => [name, `file:${path}`])),
      vue: vueVersion,
    },
    devDependencies: {
      "@playwright/test": "1.65.0",
      "@types/node": "25.3.1",
      typescript: "6.0.3",
      vite: "8.3.6",
    },
  }, null, 2) + "\n")
  writeFileSync(join(consumer, "pnpm-workspace.yaml"), [
    "packages: []",
    "overrides:",
    ...Object.entries(packed).map(([name, path]) => `  '${name}': file:${path}`),
    "",
  ].join("\n"))

  run("pnpm", ["install", "--no-frozen-lockfile", "--ignore-scripts"], consumer)
  const expectedVersions = {
    "@affino/datagrid-vue": "0.18.0",
    "@affino/datagrid-core": "0.14.3",
    "@affino/datagrid-worker": "0.7.3",
    "@affino/datagrid-formula-engine": "0.1.3",
  }
  for (const [name, version] of Object.entries(expectedVersions)) {
    const manifest = JSON.parse(readFileSync(join(consumer, "node_modules", name, "package.json"), "utf8"))
    if (manifest.version !== version) throw new Error(`${name}: expected ${version}, installed ${manifest.version}`)
    console.log(`PACKED_DEPENDENCY ${name}@${manifest.version}`)
  }
  run("pnpm", ["exec", "tsc", "--noEmit", "-p", "tsconfig.json"], consumer)
  run("pnpm", ["exec", "tsc", "--noEmit", "-p", "tsconfig.nodenext.json"], consumer)
  run("node", ["--input-type=module", "-e", "const m=await import('@affino/datagrid-vue/headless'); if(typeof m.useDataGridRuntime!=='function') throw Error('headless ESM import failed')"], consumer)
  run("pnpm", ["exec", "vite", "build"], consumer)
  for (let repetition = 1; repetition <= 10; repetition += 1) {
    console.log(`CHROMIUM_REPRO ${repetition}/10`)
    const output = execFileSync("pnpm", [
      "exec", "playwright", "test", "--config", "playwright.config.ts",
      "--output", `artifacts/repetition-${repetition}`,
    ], { cwd: consumer, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 })
    const observationLine = output.split("\n").find(line => line.startsWith("REPRO_OBSERVATION "))
    if (!observationLine) throw new Error(`Repetition ${repetition} did not emit its authoritative observation`)
    const observation = JSON.parse(observationLine.slice("REPRO_OBSERVATION ".length))
    if (observation.scrollingBeforeEdit !== true
      || observation.rows.row0?.field_0 !== 789
      || observation.rows.row1?.field_0 !== 1
      || observation.editEvents.at(-1)?.rowId !== "row-0"
      || observation.editEvents.at(-1)?.columnKey !== "field_0"
      || observation.lifecycle.mounts !== 1
      || observation.lifecycle.unmounts !== 0
      || observation.controllerStable !== true
      || observation.gridRootStable !== true
      || observation.browserErrors.length !== 0) {
      throw new Error(`Repetition ${repetition} violated the authoritative interaction assertions`)
    }
    measurements.push(observation.timings)
    if (repetition === 1) {
      const representativeDestination = resolve(workspace, "artifacts/quality/datagrid-vue-virtualized-edit-activation-browser")
      mkdirSync(representativeDestination, { recursive: true })
      cpSync(join(consumer, "artifacts/repetition-1"), join(representativeDestination, "playwright"), { recursive: true })
    }
    console.log(`PASS repetition ${repetition}: scroll-last=${observation.timings.scrollToLastLatencyMs.toFixed(1)}ms scroll-back=${observation.timings.scrollBackLatencyMs.toFixed(1)}ms editor=${observation.timings.editorActivationLatencyMs.toFixed(1)}ms`)
  }
  const percentiles = Object.fromEntries(["scrollToLastLatencyMs", "scrollBackLatencyMs", "editorActivationLatencyMs"].map(key => {
    const values = measurements.map(measurement => measurement[key]).sort((a, b) => a - b)
    return [key, { p50: percentile(values, 0.5), p95: percentile(values, 0.95), min: values[0], max: values.at(-1) }]
  }))
  const acceptanceReport = {
    candidate: expectedVersions,
    browser: "Chromium via Playwright",
    repetitions: measurements.length,
    interaction: "selected row 0, initial edit, wheel to row 99 and back, double-click row 0/field_0 while scroll suppression is active, commit 789",
    assertions: "each run read row 0=789 and row 1=1 from consumer state; correct row/column mutation; mounts=1; unmounts=0; stable controller/root; no browser errors",
    timingsMs: percentiles,
  }
  mkdirSync(resolve(workspace, "artifacts/quality"), { recursive: true })
  writeFileSync(resolve(workspace, "artifacts/quality/datagrid-vue-virtualized-edit-activation.json"), JSON.stringify(acceptanceReport, null, 2) + "\n")
  passed = true
  console.log("PACKED_VIRTUALIZED_EDIT_ACTIVATION_ACCEPTANCE_OK")
} finally {
  if (passed) rmSync(temporaryRoot, { recursive: true, force: true })
  else console.error(`PACKED_CONSUMER_ARTIFACTS_RETAINED ${temporaryRoot}`)
}

function pack(packageName) {
  const packageDirectory = resolve(workspace, `packages/${packageName}`)
  const output = execFileSync("pnpm", ["pack", "--pack-destination", temporaryRoot], {
    cwd: packageDirectory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  })
  const filename = output.trim().split("\n").at(-1)
  if (!filename) throw new Error(`pnpm pack produced no tarball for ${packageName}`)
  return resolve(temporaryRoot, filename)
}

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: "inherit" })
}

function percentile(values, quantile) {
  return values[Math.max(0, Math.ceil(values.length * quantile) - 1)]
}
