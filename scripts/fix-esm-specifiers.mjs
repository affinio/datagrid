import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distRoot = path.resolve(process.cwd(), process.argv[2] ?? "dist")

if (!existsSync(distRoot)) {
  process.exit(0)
}

const outputFiles = []
const stack = [distRoot]
while (stack.length > 0) {
  const current = stack.pop()
  if (!current) {
    continue
  }
  for (const entry of readdirSync(current)) {
    const fullPath = path.join(current, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      stack.push(fullPath)
      continue
    }
    if (entry.endsWith(".js") || entry.endsWith(".d.ts")) {
      outputFiles.push(fullPath)
    }
  }
}

const shouldKeepAsIs = (specifier) => {
  return (
    !specifier.startsWith(".") ||
    specifier.endsWith(".js") ||
    specifier.endsWith(".d.ts") ||
    specifier.endsWith(".json") ||
    specifier.endsWith(".node")
  )
}

const resolveNodeEsmSpecifier = (filePath, specifier) => {
  if (shouldKeepAsIs(specifier)) {
    return specifier
  }

  const sourceDir = path.dirname(filePath)
  const candidateBase = path.resolve(sourceDir, specifier)
  const declaration = filePath.endsWith(".d.ts")
  const extension = ".js"
  const targetExtension = declaration ? ".d.ts" : extension
  const asFile = `${candidateBase}${targetExtension}`
  const asIndex = path.join(candidateBase, `index${targetExtension}`)

  if (existsSync(asFile)) {
    return `${specifier}${extension}`
  }
  if (existsSync(asIndex)) {
    return `${specifier}/index${extension}`
  }

  return specifier
}

const rewriteSpecifiers = (content, filePath) => {
  return content.replace(/((?:\bfrom\s*|\bimport\s*(?:\(\s*)?))(["'])(\.{1,2}\/[^"']+)\2/g, (match, prefix, quote, specifier) => {
      const normalized = resolveNodeEsmSpecifier(filePath, specifier)
      if (normalized === specifier) {
        return match
      }
      return `${prefix}${quote}${normalized}${quote}`
    })
}

let changedCount = 0
for (const filePath of outputFiles) {
  const original = readFileSync(filePath, "utf8")
  const updated = rewriteSpecifiers(original, filePath)
  if (updated !== original) {
    writeFileSync(filePath, updated, "utf8")
    changedCount += 1
  }
}

process.stdout.write(`normalized esm imports in ${changedCount} files\n`)
