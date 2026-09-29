// 外壳常驻部分不得静态引入重量级模块（方案 §9）：@ddmc-ds/ui 主入口（实测首屏 +120 KB）与
// data/content.ts、data/content-source.ts（全部 mock、页面配置、资源地址；main 把 mock 与资源表拆到了
// content-source.ts，两个都不许进外壳）。按需加载的组件页、预览 iframe 不在检查范围内。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const SHELL_DIRS = ['layout', 'theme']
const SHELL_FILES = ['App.tsx', 'data/contracts.ts', 'data/pages.ts', 'search/useSearchLauncher.tsx']
const ALLOWED = new Set([join(SRC, 'layout/shell-icon-impl.ts')])

function shellFiles(): string[] {
  const out = SHELL_FILES.map((f) => join(SRC, f)).filter((f) => existsSync(f))
  for (const dir of SHELL_DIRS) {
    const full = join(SRC, dir)
    if (!existsSync(full)) continue
    for (const entry of readdirSync(full)) if (/\.tsx?$/.test(entry)) out.push(join(full, entry))
  }
  return out.filter((f) => !ALLOWED.has(f))
}

describe('外壳常驻部分的静态引入', () => {
  for (const file of shellFiles()) {
    it(relative(SRC, file), () => {
      const text = readFileSync(file, 'utf8')
      expect(text, '外壳不能静态引入 @ddmc-ds/ui 主入口，图标用 ShellIcon').not.toMatch(/^import [^;]*from '@ddmc-ds\/ui'/m)
      expect(text, '外壳不能引入 data/content.ts 或 data/content-source.ts，页面列表用 data/pages.ts').not.toMatch(
        /from '[./]*(?:data\/)?content(?:-source)?\.js'/,
      )
    })
  }
})
