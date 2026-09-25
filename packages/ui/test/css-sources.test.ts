// 仓库里所有 Tailwind CSS 入口的 `@source` 路径必须真实存在。
//
// 背景（阶段 1 Task 11）：apps/docs/src/docs.css 曾经写成 `@source '../../ui/src'`，从 apps/docs/src/
// 解析到不存在的 apps/ui/src。`pnpm docs:build` 看不出来——@tailwindcss/vite 还会从 Vite 模块图里
// 收集候选类名，构建产物照样完整；但开发服务器按需加载模块，缺了正确的 `@source` 时首屏会缺工具类，
// 预览渲染错乱且时好时坏。构建产物检查因此抓不住这类错误，这里改为直接校验路径本身。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')

/** 列出 `<repo>/<group>/*\/src/**\/*.css`（group 为 packages 或 apps） */
function cssEntries(group: string): string[] {
  const groupDir = join(REPO_ROOT, group)
  if (!existsSync(groupDir)) return []
  const out: string[] = []
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules' || name === 'dist') continue
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (name.endsWith('.css')) out.push(full)
    }
  }
  for (const pkg of readdirSync(groupDir)) {
    const src = join(groupDir, pkg, 'src')
    if (existsSync(src) && statSync(src).isDirectory()) walk(src)
  }
  return out
}

/** 取出 `@source '…'` / `@source not "…"` 的路径参数；`@source inline(…)` 不是路径，跳过 */
function sourcePaths(css: string): string[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const paths: string[] = []
  for (const m of withoutComments.matchAll(/@source\s+(?:not\s+)?(['"])(.+?)\1/g)) {
    paths.push(m[2]!)
  }
  return paths
}

describe('Tailwind 入口的 @source 路径', () => {
  const files = [...cssEntries('packages'), ...cssEntries('apps')]
  const withSources = files.filter((f) => sourcePaths(readFileSync(f, 'utf8')).length > 0)

  it('能找到声明了 @source 的 CSS 入口（防止本测试空转）', () => {
    expect(withSources.map((f) => relative(REPO_ROOT, f))).toContain('packages/ui/src/styles.css')
  })

  it.each(withSources.map((f) => [relative(REPO_ROOT, f), f] as const))('%s 的每个 @source 都指向存在的路径', (_label, file) => {
    for (const p of sourcePaths(readFileSync(file, 'utf8'))) {
      // glob 形式（含 * 或 {）只校验通配符之前的目录部分
      const literalPart = p.split(/[*{]/)[0]!
      const target = resolve(dirname(file), literalPart)
      expect(existsSync(target), `${relative(REPO_ROOT, file)} 的 @source '${p}' 解析到 ${relative(REPO_ROOT, target)}，该路径不存在`).toBe(true)
    }
  })
})
