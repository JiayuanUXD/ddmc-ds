// loadKnownClasses 的单元测试（阶段 3 任务 3，TL_UNKNOWN 的"这个类到底存不存在"判断）：直接对
// 真实仓库跑（用 REPO_ROOT，不搭建临时 fixture 仓库）——Tailwind 的编译接口要靠 node_modules
// 解析 'tailwindcss' 等 @import，臨時 tmp 目录（在仓库树外）走不到这条解析链路，真实仓库是唯一
// 能验证"裁决 1 的加载机制真的按 @ddmc-ds/ui/styles.css 这个主题入口工作"的地方；
// scan-ts.test.ts 的 TL_UNKNOWN 用例改用假的 KnownClasses（不依赖真实 Tailwind），专门验证
// scanTs 找类名表达式的 AST 逻辑，两边分工不重叠。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import type { LintConfig } from '../src/config.js'
import { loadKnownClasses, type KnownClasses } from '../src/known-classes.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const cfg: LintConfig = JSON.parse(readFileSync(new URL('../exemptions.json', import.meta.url), 'utf8'))

describe('loadKnownClasses：真实仓库（裁决 1：以 @ddmc-ds/ui/styles.css 为主题入口）', () => {
  let known: KnownClasses | null
  beforeAll(async () => {
    known = await loadKnownClasses(REPO_ROOT, cfg)
  }, 30000)

  it('真实仓库有 packages/ui/src/styles.css，加载成功（不返回 null）', () => {
    expect(known).not.toBeNull()
  })

  it('核心 Tailwind 工具类判定为已知', () => {
    expect(known!.isKnown('flex')).toBe(true)
    expect(known!.isKnown('items-center')).toBe(true)
    expect(known!.isKnown('rounded-full')).toBe(true)
  })

  it('本设计系统自己的主题工具类（由 @ddmc-ds/tokens/theme.css 注入）判定为已知', () => {
    expect(known!.isKnown('text-primary')).toBe(true)
    expect(known!.isKnown('rounded-card')).toBe(true)
    expect(known!.isKnown('bg-brand-subtle')).toBe(true)
  })

  it('相位方案 §4 举的典型写错类名例子 rounded-7 判定为未知', () => {
    expect(known!.isKnown('rounded-7')).toBe(false)
  })

  it('完全不存在的字符串判定为未知', () => {
    expect(known!.isKnown('totally-bogus-xyz')).toBe(false)
    expect(known!.isKnown('')).toBe(false)
  })

  it('变体前缀、!important：整段候选交给 Tailwind 自己处理，不用自己剥离（裁决 3）', () => {
    expect(known!.isKnown('hover:flex')).toBe(true)
    expect(known!.isKnown('flex!')).toBe(true)
    expect(known!.isKnown('!flex')).toBe(true)
    expect(known!.isKnown('hover:rounded-7')).toBe(false)
  })

  it('透明度修饰符（/）同样整段交给 Tailwind：本设计系统的语义色是手写 @utility（如 bg-brand-subtle），\
不是 @theme 的 --color-* 主题键，Tailwind 原生就不会为它生成透明度修饰变体——这不是本检查要\
补的漏洞，是"不自己剥离修饰符、按 Tailwind 真实判断"这条裁决本身的行为', () => {
    expect(known!.isKnown('bg-brand-subtle/50')).toBe(false)
  })

  it('项目自有 CSS 类（sheet.css/toast.css 的类选择器）判定为已知——裁决 2 第一条', () => {
    expect(known!.isKnown('ddmc-sheet')).toBe(true)
    expect(known!.isKnown('ddmc-sheet-header')).toBe(true)
    expect(known!.isKnown('ddmc-sheet-close')).toBe(true)
    expect(known!.isKnown('ddmc-sheet-content')).toBe(true)
    expect(known!.isKnown('ddmc-toast')).toBe(true)
  })

  it('文档站正文排版类（apps/docs/src/styles/prose.css 的 .docs-prose）也判定为已知——CSS 选择器扫描覆盖 apps/*/src', () => {
    expect(known!.isKnown('docs-prose')).toBe(true)
  })
})

describe('loadKnownClasses：packages/ui/src/styles.css 不存在时优雅跳过（与 loadPrimitives 对缺清单的处理方式一致）', () => {
  it('root 下没有这个文件时返回 null，不抛异常', async () => {
    const result = await loadKnownClasses('/tmp/ddmc-token-lint-known-classes-missing-root', cfg)
    expect(result).toBeNull()
  })
})
