/**
 * 文档站全套测试分批运行器：
 * 1. `browser` 组在单次 Playwright Chromium 会话内累计挂载过多 `/preview.html` 预览 iframe（每次约 1,524 个模块请求）会触发渲染进程内存/通道上限导致断连，
 *    而单进程同时开多个标签页（`BROWSER_MAX_WORKERS > 1`）又会叠加并发请求超过 Chromium 1,350 上限触发 `net::ERR_INSUFFICIENT_RESOURCES`；
 * 2. 因此保持 `BROWSER_MAX_WORKERS = 1`，并将 `test/browser/**\/*.test.tsx` 按文件体积降序轮询均分到多个小批次中依次重启 Chromium 运行，避免单会话累积过载；
 * 3. `unit`（含真实 `vite build`）全部浏览器批次结束后再跑，避免与 Chromium 争抢 CPU。
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const DOCS_ROOT = fileURLToPath(new URL('..', import.meta.url))
const VITEST_BIN = join(DOCS_ROOT, 'node_modules/vitest/vitest.mjs')
const BROWSER_TESTS_DIR = join(DOCS_ROOT, 'test/browser')
const BROWSER_BATCH_COUNT = 11
const HEAVY_PREVIEW_RE = /(?:preview|surface-layers|component-page|component-stage|device-shell)/

function collectBrowserTestFiles(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== '__screenshots__') files.push(...collectBrowserTestFiles(full))
    } else if (entry.isFile() && entry.name.endsWith('.test.tsx')) {
      files.push(relative(DOCS_ROOT, full))
    }
  }
  return files
}

function splitIntoBatches(files: string[], batchCount: number): string[][] {
  const sorted = [...files].sort((a, b) => {
    const heavyDiff = Number(HEAVY_PREVIEW_RE.test(b)) - Number(HEAVY_PREVIEW_RE.test(a))
    if (heavyDiff !== 0) return heavyDiff
    return statSync(join(DOCS_ROOT, b)).size - statSync(join(DOCS_ROOT, a)).size || a.localeCompare(b)
  })
  const batches: string[][] = Array.from({ length: batchCount }, () => [])
  sorted.forEach((file, index) => {
    batches[index % batchCount]!.push(file)
  })
  return batches.filter((batch) => batch.length > 0)
}

function runVitest(args: string[]): void {
  const result = spawnSync(process.execPath, [VITEST_BIN, 'run', ...args], {
    cwd: DOCS_ROOT,
    stdio: 'inherit',
  })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const forwardedArgs = process.argv.slice(2)
if (forwardedArgs.length > 0) {
  runVitest(forwardedArgs)
} else {
  const browserFiles = collectBrowserTestFiles(BROWSER_TESTS_DIR)
  const batches = splitIntoBatches(browserFiles, BROWSER_BATCH_COUNT)
  for (const [index, batch] of batches.entries()) {
    console.log(`\n[docs test] browser batch ${index + 1}/${batches.length} (${batch.length} files): ${batch.join(', ')}`)
    runVitest(['--project', 'browser', ...batch])
  }
  for (const project of ['system-dark', 'icon-safety-net', 'icon-safety-net-counterproof', 'unit']) {
    console.log(`\n[docs test] project ${project}`)
    runVitest(['--project', project])
  }
}
