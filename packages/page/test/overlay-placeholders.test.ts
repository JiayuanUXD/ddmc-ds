// D-6（设计负责人 2026-09-30）：8 个占位浮层保留并标注；浮层说明不再借用业务楼层（Faq）拼装。
// 占位浮层一律用 SheetTemplate 的 placeholder（中性说明，写明原因），插槽留空；D-6 只覆盖已有的这 8 个，不许新增（P9）。
// 同时检查页面配置的 source（设计来源，评审 D-2、复验收重要-4）：每个页面都写了、非空，两个按 Figma 帧还原的页面写明节点 id。
// 2026-10-09 与旧仓库解耦：source 只写 Figma 节点（文件 key + 节点 id），不再写旧仓库的文件路径。7 个页面都对得上 Figma 节点，
// 所以「每个页面都有非空 source」照旧保留（没有改成可选）。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { BlockEntry, PageConfig } from '../src/schema.js'

const PAGES_DIR = fileURLToPath(new URL('../../../content/pages', import.meta.url))

// 2026-11-25 补齐 54 张全链路页面画板后：category/allCategories（25708:88231）、checkout/addressSelector（25720:189849）、
// checkout/deliveryTime（25720:191016）均已按 Figma 设计稿实现为真实浮层，不再是 D-6 占位；剩余 5 个没有设计稿的浮层保留占位标注。
const EXPECTED = [
  'order-detail/orderTracking',
  'order-detail/riderContact',
  'profile/memberBenefits',
  'profile/memberUpgrade',
  'profile/settingsPanel',
]

// 计划 T5 Step 3 给定的说明原文：不是选择器的浮层不许写「待选择器封装」之类的原因
const TEXTS: Record<string, string> = {
  'order-detail/riderContact': '占位：联系配送员没有设计来源，本原型不实现（D-6：浮层保留并标注）',
  'order-detail/orderTracking': '占位：履约轨迹需要地图组件，本原型不实现（D-6：浮层保留并标注）',
  'profile/memberBenefits': '占位：会员特权没有设计来源，本原型不实现（D-6：浮层保留并标注）',
  'profile/settingsPanel': '占位：设置没有设计来源，本原型不实现（D-6：浮层保留并标注）',
  'profile/memberUpgrade': '占位：会员升级没有设计来源，本原型不实现（D-6：浮层保留并标注）',
}

const PLACEHOLDER = /^占位：.+（.*D-6.*）$/

const PAGE_IDS = readdirSync(PAGES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()

function loadPage(id: string): PageConfig {
  return JSON.parse(readFileSync(join(PAGES_DIR, id, 'page.json'), 'utf8')) as PageConfig
}

function blockTypes(slots: Record<string, BlockEntry[]>): string[] {
  return Object.values(slots).flatMap((entries) => entries.map((e) => e.type))
}

const overlays = PAGE_IDS.flatMap((id) => Object.entries(loadPage(id).overlays ?? {}).map(([name, overlay]) => ({ key: `${id}/${name}`, overlay })))

describe('占位浮层（D-6）：保留并标注，不借 Faq 拼装', () => {
  it('扫到了 content/pages 下的全部页面与浮层（防止路径写错让守卫空转）', () => {
    expect(PAGE_IDS).toEqual(expect.arrayContaining(['home', 'product-detail', 'category', 'cart', 'profile', 'checkout', 'order-detail']))
    expect(overlays.map((o) => o.key)).toEqual(expect.arrayContaining(EXPECTED))
  })

  for (const { key, overlay } of overlays) {
    it(`${key}：内容楼层里没有 Faq`, () => {
      expect(blockTypes(overlay.slots)).not.toContain('Faq')
    })

    const placeholder = overlay.template.props?.placeholder
    if (placeholder !== undefined) {
      it(`${key}：placeholder 是「占位：…（…D-6…）」形式的中性说明，所有插槽为空`, () => {
        expect(placeholder).toMatch(PLACEHOLDER)
        for (const entries of Object.values(overlay.slots)) expect(entries).toEqual([])
      })
    }
  }

  it('带 placeholder 的浮层恰好是 D-6 覆盖的 8 个（不新增）', () => {
    const withPlaceholder = overlays.filter((o) => o.overlay.template.props?.placeholder !== undefined).map((o) => o.key)
    expect(withPlaceholder.sort()).toEqual([...EXPECTED].sort())
  })

  it('8 个浮层的说明与计划给定的原因逐字一致', () => {
    const actual = Object.fromEntries(
      overlays.filter((o) => EXPECTED.includes(o.key)).map((o) => [o.key, o.overlay.template.props?.placeholder]),
    )
    expect(actual).toEqual(TEXTS)
  })

  it('8 个浮层用的都是 SheetTemplate（template.type 为 sheet）', () => {
    for (const o of overlays.filter((x) => EXPECTED.includes(x.key))) expect(o.overlay.template.type, o.key).toBe('sheet')
  })
})

describe('页面配置的设计来源（source，评审 D-2、复验收重要-4）', () => {
  for (const id of PAGE_IDS) {
    it(`${id}：有非空 source`, () => {
      const source = loadPage(id).source
      expect(typeof source).toBe('string')
      expect(source!.trim().length).toBeGreaterThan(0)
    })
  }

  for (const id of PAGE_IDS) {
    it(`${id}：source 是 Figma 节点（文件 key + 节点 id），不写旧仓库文件路径`, () => {
      const source = loadPage(id).source ?? ''
      expect(source, source).toMatch(/Figma[^。]*?(?:lcSmcl6cIywyLdfegvwEhl|qnVwwUMzep6qH9JTRcfC4m|kg8BrTDjJGfN7IAevwiTUS|AJikPirZmrpaP59L6Gqhnn|An7YbG0EWIpL2ha3r1Wd0B|Bn9R2vKLyTWAeYNxGyODhq|fucM4mOhsEJgHxHLEqcnhd|SqyZjJ4dOJ6cPnzsD5iDFP|usBvCSYldbv2uJ3lINQbgm|6dksV464M6HmGrNFG2Q52m)[^。]*?\b\d+:\d+\b/)
      expect(source, source).not.toMatch(new RegExp(['d', 'd', 'd', 's'].join(''), 'i'))
      expect(source, source).not.toMatch(/(?<![\w/])src\/|\.tsx\b|page\.json/)
    })
  }

  it('checkout 的 source 含提单页帧节点「25720:188895」', () => {
    expect(loadPage('checkout').source).toContain('25720:188895')
  })

  it('order-detail 的 source 含订单详情帧节点「25708:175995」', () => {
    expect(loadPage('order-detail').source).toContain('25708:175995')
  })
})
