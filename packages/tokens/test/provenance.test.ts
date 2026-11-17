// 接手 T8（计划 Review Focus 2：出处写得像真的却无法复核——黑金卡出处查不到、订单变量把 Figma 写成别处、对照表行号指向无关代码）：
// 出处必须能复核（G10）。只检查接手期间整组重写或新登记的组（CHECKED_GROUPS），后续任务按 P3⑥ 把本任务新增或改写过描述的组名追加进来。
// 2026-10-09 与旧仓库解耦（设计负责人：两个独立项目，不再产生关系）：出处不再接受旧仓库的「src/…:行」，原来这样写的改成 Figma 节点
// （文件 key + 节点 id），对不上 Figma 的删掉出处、只留取值与用途。这些组改写后全部落在 Figma 节点上，所以组内的格式要求照旧是
// 「Figma 节点、由已有变量推导、无出处（…治理项…）」三种之一（只去掉了旧仓库那一种，没有为「只写用途」放宽）；组外的变量不查格式，
// 但全部变量都不许再写旧仓库名与旧仓库的「src/…:行」。
import { describe, expect, it } from 'vitest'
import { loadTokenManifest } from '../src/manifest.js'

// 接手 T9 加「我的」页四组（ProfileBenefitBar 全部复用已有变量，没有组件值）；接手 T11 加三个订单楼层组；接手 T12 加提单页的二级页骨架、
// NavBar（新增大号标题、改写三条旧描述）、收货地址、绿卡会员、价格明细五组（PageNotice、CheckoutPayBar 全部复用已有变量，没有组件值）；
// 接手 T13 加订单详情页的 NoticeBar（新类型 white-button 的两个颜色，并补写五条旧描述的出处）、小哥面板、预约时间与地址、鱼塘
// 与广告位（高度）共五组（OrderStatusHeader 全部复用已有变量，没有组件值）；接手整修 A（T14 建议修复 1–7）加金刚位（改取值与描述，整组描述
// 补写出处）、灵魂菜谱（新增封面艺术字，整组改写）、分类页头部（新增两种文字，整组改写）与新建的分类页主视图、购物车商品组、购物车结算栏三组
export const CHECKED_GROUPS = ['primary-template', 'profile-header', 'profile-order-belt', 'profile-ad-row', 'profile-service-grid', 'order-action-bar', 'order-item', 'order-item-corridor', 'secondary-template', 'nav-bar', 'checkout-address-delivery', 'checkout-member-card', 'checkout-price-detail', 'notice-bar', 'order-rider-panel', 'order-info-rows', 'order-reward-entry', 'ad-slot', 'icon-grid', 'soul-recipe', 'category-header', 'category-view', 'cart-item-group', 'cart-settle-bar']

/** 旧仓库的「src/…:行」出处写法（前面不能紧挨字母、斜杠——本仓库自己的 packages/…/src/… 路径不算） */
const LEGACY_LINE = /(?<![\w/.-])src\/[^\s，。；（）()]+\.(?:tsx|ts|md|json|css):\d+/
/** 旧仓库名（按字符拼出，免得 tools/structure 的解耦守卫命中这份测试） */
const LEGACY_NAME = new RegExp(['d', 'd', 'd', 's'].join(''), 'i')
const FIGMA_NODE = /Figma[^。]*?(?:AJikPirZmrpaP59L6Gqhnn|An7YbG0EWIpL2ha3r1Wd0B|Bn9R2vKLyTWAeYNxGyODhq|fucM4mOhsEJgHxHLEqcnhd)[^。]*?\b\d+:\d+\b/
const DERIVED = /由 [a-z][a-z0-9.-]+ 推导/
const UNKNOWN = /^无出处（待设计负责人确认，治理项 [a-zA-Z.]+）/

const tokens = loadTokenManifest().tokens

describe('设计变量出处格式（Review Focus 2，G10；2026-10-09 起不接受旧仓库出处）', () => {
  for (const group of CHECKED_GROUPS) {
    const entries = tokens.filter((t) => t.path.startsWith(`${group}.`))

    it(`${group}：组里至少有 1 个变量（防止组名写错让测试空转）`, () => {
      expect(entries.length).toBeGreaterThan(0)
    })

    for (const entry of entries) {
      it(`${entry.path}：描述是 Figma 节点（文件 key + 节点 id）、由已有变量推导或「无出处（…治理项…）」之一；不写旧仓库名与旧仓库「src/…:行」`, () => {
        const d = entry.description ?? ''
        expect(FIGMA_NODE.test(d) || DERIVED.test(d) || UNKNOWN.test(d), `描述：${d}`).toBe(true)
        expect(LEGACY_LINE.test(d), `仍是旧仓库「src/…:行」出处：${d}`).toBe(false)
        expect(LEGACY_NAME.test(d), `仍提到旧仓库名：${d}`).toBe(false)
      })
    }
  }

  it('全部设计变量（不只上面这些组）的描述都不写旧仓库名、不写旧仓库「src/…:行」出处', () => {
    const offenders = tokens.filter((t) => LEGACY_NAME.test(t.description ?? '') || LEGACY_LINE.test(t.description ?? '')).map((t) => t.path)
    expect(offenders).toEqual([])
  })
})
