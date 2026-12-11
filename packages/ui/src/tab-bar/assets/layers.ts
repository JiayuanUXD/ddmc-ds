// 控制方裁决 P3-R20（task-11-fix1-brief.md）：这个模块里的 `inset` 是"资产自身相对其容器的内部
// 比例"，不是设计变量——设计稿每个 tab 的选中/未选中图层都是画师按 Figma 图层原始位置直接量出来的
// 像素/百分比，换了任何一张替代图都要跟着重新量，登记成 token 不会带来"以后复用同一个值"的收益，
// 反而会让 packages/tokens 里塞满一次性、不跨组件复用的坐标数字。因此这里直接用百分比字面量表达
// （本仓库 `pnpm lint:tokens` 对百分比字面量放行——见 tools/token-lint/exemptions.json 的
// `allowPercentages: true`、global-constraints.md「百分比放行」），不走 provisional 组件值流程。
//
// 每一层的写法（设计参考 Figma An7YbG0EWIpL2ha3r1Wd0B 3908:19561「底部导航」）：一个 `position:absolute` 的包装
// div（`inset` 定位）套一个 `alt=""` `aria-hidden` 铺满 100%×100% 的 `<img>`。百分比来源分两种：
// - 原本就按百分比 inset 给出的（首页/分类/吃什么/购物车/我的），原样照抄；
// - 原本按绝对像素位置给出的（榜单、AI 文字），按控制方裁决换算成"像素 ÷ 容器边长 × 100"，
//   四舍五入到 4 位小数，注释里写清楚换算前的像素来源。
import { vars } from '@ddmc-ds/tokens'
import type { LayeredImageLayer } from '../../layered-image.js'
import type { TabBarIconAssetKey } from './icon-asset-keys.js'
import aiCircleSrc from './ai-circle.svg'
import aiTextSrc from './ai-text.svg'
import cartDefaultSrc from './cart-default.svg'
import cartSelBodySrc from './cart-sel-body.svg'
import cartSelSubSrc from './cart-sel-sub.svg'
import cateDefaultSrc from './cate-default.svg'
import cateSelBgSrc from './cate-sel-bg.svg'
import cateSelIconSrc from './cate-sel-icon.svg'
import eatDefaultSrc from './eat-default.svg'
import eatSel1Src from './eat-sel-1.svg'
import eatSel2Src from './eat-sel-2.svg'
import eatSelUnionSrc from './eat-sel-union.svg'
import homeDefaultSrc from './home-default.svg'
import homeSelBgSrc from './home-sel-bg.svg'
import homeSelIconSrc from './home-sel-icon.svg'
import mineDefaultSrc from './mine-default.svg'
import mineSelGroupSrc from './mine-sel-group.svg'
import mineSelInterSrc from './mine-sel-inter.svg'
import mineSelUnionSrc from './mine-sel-union.svg'
import rankDefaultSrc from './rank-default.svg'
import rankSelectedSrc from './rank-selected.svg'
import storeSrc from './store.png'

// Track C（fix-wave.md）：TabBarIconAssetKey 单一来源到 icon-asset-keys.ts（不含 .svg 导入，
// tab-bar.contract.ts 的 zod enum 也从那边取，不再各自维护一份同样的键名清单）；这里重新导出，
// TabBar.tsx 继续 `import type { TabBarIconAssetKey } from './assets/layers.js'` 不用改路径。
export type { TabBarIconAssetKey } from './icon-asset-keys.js'

/** 与 `LayeredImageLayer`（`src/layered-image.tsx`）结构相同，取本地别名只是让本文件的类型签名读起来
 * 是"tab bar 自己的层"，不强制调用方知道这个类型来自共享模块。 */
export type TabBarAssetLayer = LayeredImageLayer

export interface TabBarIconAssetSpec {
  /** 对应设计稿每个图标外层容器是否 `overflow:hidden`——除"吃什么"以外都是 true（Part B 已核实：
   * 「吃什么」的 Union 轮廓比 30×30 容器略大，不裁切） */
  overflowHidden: boolean
  /** 选中时文字是否转品牌色，默认 true。超市页的吉祥物图标设计稿里文字不高亮（Figma AJikPirZmrpaP59L6Gqhnn 27004:55170） */
  highlightLabel?: boolean
  default: TabBarAssetLayer[]
  selected: TabBarAssetLayer[]
}

/**
 * 组件暗黑模式 D4：线条切图（未选中整张图标、选中时叠在渐变块上的线条，颜色都是 #1A1A1A 画在图片里）夜间换成主要图标色的单色图层
 * （color.icon.primary：浅色 #1A1A1A 与切图相同，夜间 #F9F9F9——Figma J8ggVhfJYKHceGctw21hOo 2102:33436 分类页夜间帧的底部导航，线条与填充都是 #F9F9F9）；
 * 选中的绿色渐变块不变（同一夜间帧里渐变块与白天相同），不着色。榜单（rank）未选中的切图是纯单色 #333333，与其余未选中图标同类，同样换成主要图标色
 * （浅色仍画原切图，像素不变；D4 评审 I1）；选中态把线条与金色渐变奖杯画在同一张图里，换成单色图层会把渐变一起染掉，没有夜间稿，保持原样（tokens.darkDerived）。
 */
const OUTLINE = vars.color.icon.primary

export const TAB_ICON_ASSET_LAYERS: Record<TabBarIconAssetKey, TabBarIconAssetSpec> = {
  home: {
    overflowHidden: true,
    default: [{ src: homeDefaultSrc, inset: '15.74% 15.83% 14.17% 15.83%', tint: OUTLINE }],
    selected: [
      { src: homeSelBgSrc, inset: '23.33% 19.17% 15.5% 28.33%' },
      { src: homeSelIconSrc, inset: '15.74% 15.83% 14.17% 15.83%', tint: OUTLINE },
    ],
  },
  category: {
    overflowHidden: true,
    default: [{ src: cateDefaultSrc, inset: '16.07% 13.85% 12.36% 14.47%', tint: OUTLINE }],
    selected: [
      { src: cateSelBgSrc, inset: '30% 16.67% 15% 28.33%' },
      { src: cateSelIconSrc, inset: '16.07% 13.85% 12.36% 14.47%', tint: OUTLINE },
    ],
  },
  eat: {
    overflowHidden: false, // 这里不裁切
    default: [{ src: eatDefaultSrc, inset: '12.92% 9.58%', tint: OUTLINE }],
    selected: [
      { src: eatSel1Src, inset: '53.33% 13.33% 16.67% 26.67%' },
      { src: eatSel2Src, inset: '23.33% 16.67% 51.67% 33.33%' },
      { src: eatSelUnionSrc, inset: '13.33% 10%', tint: OUTLINE },
    ],
  },
  rank: {
    overflowHidden: true,
    // 原像素位置 top:5.09,left:2.95,width:24.1,height:21.8，容器 30×30。
    // 换算：top 5.09/30=16.9667%；left (30-2.95-24.1)/30 恰好也是 2.95/30=9.8333%（24.1 在 30 里
    // 左右对称）；bottom (30-5.09-21.8)/30=3.11/30=10.3667%。default/selected 是同一份绝对定位，
    // 只换图，因此两个状态的 inset 相同。
    default: [{ src: rankDefaultSrc, inset: '16.9667% 9.8333% 10.3667% 9.8333%', tint: OUTLINE }],
    selected: [{ src: rankSelectedSrc, inset: '16.9667% 9.8333% 10.3667% 9.8333%' }],
  },
  cart: {
    overflowHidden: true,
    default: [{ src: cartDefaultSrc, inset: '16.67% 11.36% 15.33% 10%', tint: OUTLINE }],
    selected: [
      { src: cartSelSubSrc, inset: '36.67% 13.33% 26.67% 29.16%' },
      { src: cartSelBodySrc, inset: '16.67% 11.37% 15.33% 10%', tint: OUTLINE },
    ],
  },
  mine: {
    overflowHidden: true,
    default: [{ src: mineDefaultSrc, inset: '15% 21.67% 15.54% 21.67%', tint: OUTLINE }],
    selected: [
      { src: mineSelInterSrc, inset: '58.53% 23.37% 16.67% 31.67%' },
      { src: mineSelGroupSrc, inset: '16.67% 31.12% 46.12% 31.67%' },
      { src: mineSelUnionSrc, inset: '15% 21.67% 15.54% 21.67%', tint: OUTLINE },
    ],
  },
  // 超市页中间位的吉祥物「叮咚便利」：位图 40×40，比 30×30 容器大，向上冒出 10、左右各 5（Figma AJikPirZmrpaP59L6Gqhnn 27004:55170）；
  // 彩色图不做夜间着色，选中与未选中是同一张图
  store: {
    overflowHidden: false,
    highlightLabel: false,
    default: [{ src: storeSrc, inset: '-33.33% -16.67% 0% -16.67%' }],
    selected: [{ src: storeSrc, inset: '-33.33% -16.67% 0% -16.67%' }],
  },
}

/** AI 广告位（`variant:'ai'`）：38×38 渐变圆铺满容器（直接铺满 100%，不是
 * LayerImg 的 inset 写法），"Ai✦" 文字层叠在上面。 */
export const AI_CIRCLE_SRC: string = aiCircleSrc

export const AI_TEXT_LAYER: TabBarAssetLayer = {
  src: aiTextSrc,
  // 原像素位置 top:8.99,left:8.24,width:20.994,height:17.012，容器 38×38。
  // 换算：top 8.99/38=23.6579%；left 8.24/38=21.6842%；right (38-8.24-20.994)/38=8.766/38=23.0684%；
  // bottom (38-8.99-17.012)/38=11.998/38=31.5737%。
  inset: '23.6579% 23.0684% 31.5737% 21.6842%',
}
