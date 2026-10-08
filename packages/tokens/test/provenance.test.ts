// 接手 T8（计划 Review Focus 2：出处写得像真的却无法复核——黑金卡「来自 ddds」、订单变量把 Figma 说成 ddds、对照表行号指向无关代码）：
// 出处必须能复核（G10）。只检查接手期间整组重写或新登记的组（CHECKED_GROUPS），每个变量的 $description 必须命中下面四种格式之一，
// 而且提到 ddds 就必须同时给出 src/…:行。后续任务按 P3⑥ 把本任务新增或改写过描述的组名追加进 CHECKED_GROUPS。
import { describe, expect, it } from 'vitest'
import { loadTokenManifest } from '../src/manifest.js'

// 接手 T9 加「我的」页四组（ProfileBenefitBar 全部复用已有变量，没有组件值）；接手 T11 加三个订单楼层组；接手 T12 加提单页的二级页骨架、
// NavBar（新增大号标题、改写三条旧描述）、收货地址、绿卡会员、价格明细五组（PageNotice、CheckoutPayBar 全部复用已有变量，没有组件值）；
// 接手 T13 加订单详情页的 NoticeBar（新类型 white-button 的两个颜色，并把五条旧描述改成 ddds src/…:行）、小哥面板、预约时间与地址、鱼塘
// 与广告位（高度）共五组（OrderStatusHeader 全部复用已有变量，没有组件值）；接手整修 A（T14 建议修复 1–7）加金刚位（改取值与描述，整组描述
// 按 src/…:行 改写）、灵魂菜谱（新增封面艺术字，整组改写）、分类页头部（新增两种文字，整组改写）与新建的分类页主视图、购物车商品组、购物车结算栏三组
export const CHECKED_GROUPS = ['primary-template', 'profile-header', 'profile-order-belt', 'profile-ad-row', 'profile-service-grid', 'order-action-bar', 'order-item', 'order-item-corridor', 'secondary-template', 'nav-bar', 'checkout-address-delivery', 'checkout-member-card', 'checkout-price-detail', 'notice-bar', 'order-rider-panel', 'order-info-rows', 'order-reward-entry', 'ad-slot', 'icon-grid', 'soul-recipe', 'category-header', 'category-view', 'cart-item-group', 'cart-settle-bar']

const DDDS_LINE = /src\/[^\s，。；（）()]+\.(?:tsx|ts|md|json|css):\d+/
const FIGMA_NODE = /Figma[^。]*?(?:AJikPirZmrpaP59L6Gqhnn|An7YbG0EWIpL2ha3r1Wd0B)[^。]*?\b\d+:\d+\b/
const DERIVED = /由 [a-z][a-z0-9.-]+ 推导/
const UNKNOWN = /^无出处（待设计负责人确认，治理项 [a-zA-Z.]+）/

const tokens = loadTokenManifest().tokens

describe('设计变量出处格式（Review Focus 2，G10）', () => {
  for (const group of CHECKED_GROUPS) {
    const entries = tokens.filter((t) => t.path.startsWith(`${group}.`))

    it(`${group}：组里至少有 1 个变量（防止组名写错让测试空转）`, () => {
      expect(entries.length).toBeGreaterThan(0)
    })

    for (const entry of entries) {
      it(`${entry.path}：描述是 ddds src/…:行、Figma 节点 id、由已有变量推导或「无出处（…治理项…）」之一；提到 ddds 就给出 src/…:行`, () => {
        const d = entry.description ?? ''
        expect(DDDS_LINE.test(d) || FIGMA_NODE.test(d) || DERIVED.test(d) || UNKNOWN.test(d), `描述：${d}`).toBe(true)
        if (d.includes('ddds')) expect(DDDS_LINE.test(d), `提到 ddds 却没有 src/…:行：${d}`).toBe(true)
      })
    }
  }
})
