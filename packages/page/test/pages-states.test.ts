// 页面状态覆盖（阶段 4–5 修复波 Track 5，评审 I4：D4「单页多状态」）。
// 断言两件事：
// 1. 阶段 5 新增的 5 个页面各自至少声明一个命名状态（此前 5 个页面都没有）；
// 2. 每个状态**真的改变了渲染输入**——把它 patch 合并进楼层 props 之后，至少有一个楼层的
//    props 与默认态不同（防止出现"声明了状态但什么都改不了"的空状态）。
// 渲染正确性由 `pnpm check:pages`（会用同一个 applyPatch 合并后跑契约校验）与文档站的
// 状态切换预览保证，这里只守住"状态确实有内容、确实有效果"。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { resolveRefs } from '../src/refs.js'
import { loadContent } from '../src/content-node.js'
import { applyPatch, applyState } from '../src/state.js'
import type { BlockEntry, PageConfig } from '../src/schema.js'

const PAGES_DIR = fileURLToPath(new URL('../../../content/pages', import.meta.url))
// 接手 T12：提单页按 Figma 帧 25720:188895 补齐后没有命名状态——帧只有一个默认态，原来的「未选收货地址」没有设计来源，
// 按 Q7 取 C 删除（治理项 rules.orderPagesStatesSource）；「没有状态」由 packages/page/test/browser/checkout-page.test.tsx 钉住
const PHASE5_PAGES = ['category', 'cart', 'profile', 'order-detail']

function loadPage(id: string): PageConfig {
  return JSON.parse(readFileSync(join(PAGES_DIR, id, 'page.json'), 'utf8')) as PageConfig
}

function entriesOf(page: PageConfig): BlockEntry[] {
  return [...(page.slots.content ?? []), ...(page.slots.footer ?? [])]
}

describe('页面状态：阶段 5 的页面（提单页除外，见上）都有可切换状态（D4）', () => {
  for (const id of PHASE5_PAGES) {
    it(`${id} 至少声明一个状态，且每个状态都真的改变了渲染输入`, () => {
      const page = loadPage(id)
      const states = Object.entries(page.states ?? {})
      expect(states.length, `${id} 没有声明任何状态`).toBeGreaterThan(0)

      for (const [name, state] of states) {
        expect(state.label, `${id} 的状态 ${name} 没有中文名`).toBeTruthy()
        const applied = applyState(page, name)
        const content = loadContent(join(PAGES_DIR, '..'))
        const base = applyState(page)
        const changed =
          applied.overlay !== base.overlay ||
          entriesOf(page).some((entry) => {
            const visibleBefore = entry.visible === undefined ? true : Boolean(resolveRefs(entry.visible, { content, vars: base.vars }))
            const visibleAfter = entry.visible === undefined ? true : Boolean(resolveRefs(entry.visible, { content, vars: applied.vars }))
            if (visibleBefore !== visibleAfter) return true
            const patch = applied.patch[entry.id]
            const before = resolveRefs(applyPatch(entry.props, base.patch[entry.id]), { content, vars: base.vars })
            const after = resolveRefs(applyPatch(entry.props, patch), { content, vars: applied.vars })
            return JSON.stringify(before) !== JSON.stringify(after)
          })
        if (name === page.defaultState) continue
        expect(changed, `${id} 的状态「${state.label}」没有改到任何楼层的 props、显隐或浮层，切了也没有效果`).toBe(true)
      }
    })
  }

  it('仓库全部页面的状态名与状态内 patch 的楼层 id 都自洽（patch 指向的楼层必须存在）', () => {
    for (const id of readdirSync(PAGES_DIR)) {
      const page = loadPage(id)
      const ids = new Set(entriesOf(page).map((entry) => entry.id))
      for (const [name, state] of Object.entries(page.states ?? {})) {
        for (const blockId of Object.keys(state.patch ?? {})) {
          expect(ids.has(blockId), `${id} 的状态 ${name} 的 patch 指向不存在的楼层 ${blockId}`).toBe(true)
        }
      }
    }
  })
})
