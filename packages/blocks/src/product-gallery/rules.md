# 商品主图区（ProductGallery）使用规则

参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:142881（主图；主图导航 25708:142884）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。事件 `anchorPress`（载荷 `{ anchor }`）、`careGuidePress`（无载荷），英文驼峰；没有中文枚举值；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜设计取值｜设计变量｜解析值｜是否一致」表）；本文件「视觉简化」列了两处简化（压暗渐变合并、选中锚点胶囊）；
- (c) 示例：契约变体 2 个（default、minimal），示例 2 个（`product-gallery.demos.tsx:9`、`:23`），一一对应；
- (d) 测试：点击——`packages/blocks/test/browser/blocks.test.tsx:160`（anchorPress 载荷）、`:174`（careGuidePress）；点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:151`、`:152`（`anchorPress` `{ anchor: '视频' }`、`careGuidePress`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4 修复轮 1）；
- 转为 stable 的条件：补逐项对照表。

## 什么时候用

商品详情页首屏顶部的主图区域，`content` 插槽的第一个楼层。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 传多张 `images` 想要轮播 → 只显示 `images[0]`，其余暂不展示
- 以为点锚点后选中态会自己切换 → 楼层没有内部状态，只发 `anchorPress`（`{ anchor }`，值是该锚点的 `label`），选中态由页面改 `anchors[].active`
- 传了 `totalCount` → 任何 `active` 的锚点都显示成「文字1/总数」，不限「图片」锚点
- 不传 `anchors`、`careGuide` → 对应的胶囊和养护手册入口不渲染（`anchors` 默认 `[]`）
- 没绑定 `anchorPress`、`careGuidePress` → 胶囊和入口渲染成视觉相同的不可交互元素

## Props 与期望的 mock 路径

| Prop | 类型 | 期望的 mock 路径 | 说明 |
|------|------|------|------|
| `images` | `string[]`（必填，至少 1 张） | `product.gallery.images` | 商品主图列表（URL）；当前只展示 `images[0]`，其余留待后续阶段实现轮播/`$asset` 解析 |
| `totalCount` | `number`（可选） | `product.gallery.totalCount` | 选中「图片」锚点时显示"图片1/总数" |
| `anchors` | `{ label: string; active?: boolean }[]`（默认 `[]`） | `product.gallery.anchors` | 主图右下角媒体分类胶囊 |
| `careGuide` | `string`（可选） | `product.gallery.careGuide` | 养护手册入口文案 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `anchorPress` | `{ anchor: string }` | 点击某个锚点，`anchor` 为该锚点的 `label` |
| `careGuidePress` | 无 | 点击养护手册入口 |

## 决策：`anchors` 用对象数组

如果锚点是纯字符串数组、选中态靠组件内部比较锚点文字（如 `a === '图片'`）来判断，就等于把"哪个锚点
是选中态"这一页面数据钉死在组件代码里的一个字面量上（要求调用方的锚点文案必须精确等于某个约定好的词）。
本组件把"是否选中"做成每个锚点自己的 `active` 字段，数据驱动，不依赖锚点文字的具体取值。

## 视觉简化

- **主图压暗渐变**：设计稿用两条独立的斜向渐变叠加（178.04deg 与 176.21deg，各自两个停靠点）。
  新实现合并成一条竖直四段渐变（`product-gallery.scrim-top`/`scrim-bottom` 两个组件值），视觉效果
  等价（顶部压暗、中段透明、底部再压暗，保证锚点胶囊贴在浅色照片上时仍可读），颜色/渐隐条带高度
  全部来自设计变量。裁切百分比（`top: -26.08%`、`height: 136.85%`）不做简化——
  `pnpm lint:tokens` 的 `allowPercentages` 配置允许百分比，不需要简化这部分。
- 选中锚点的"胶囊里再嵌一层胶囊"效果做了简化：不再单独做内层胶囊的内边距/圆角层级，
  改为选中态直接在同一个 `Pressable` 上应用背景色（`product-gallery.pill-selected-bg`）+ 胶囊圆角，
  视觉上仍是"选中项有一个更深的胶囊底"，只是实现更直接。

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.ProductGallery.render(
  { images: [mainPhoto], totalCount: 6, anchors: [{ label: '图片', active: true }, { label: '视频' }], careGuide: '养护手册' },
  demoBlockContext('gallery-1'),
)
```

## 触控热区

锚点胶囊同一行、间距 9px，横向扩到 44px 会重叠（CONVENTIONS §8.3）。用 `hit-area-min-y` 只加高，视觉宽可以小于 44px。纵向命中高 44px。

## 已登记、尚未使用的设计变量

下面这些组件值登记在 `packages/tokens/src/component/product-main-image.json`——组名沿用「商品主图区」这个旧叫法，没有同名组件，路径不改名。本楼层按上面「视觉简化」把两条斜向压暗渐变合并成 `product-gallery.scrim-top`/`scrim-bottom`，没有用到它们，所以本页「设计变量」一节（只列实现真正用到的）里没有它们。保留是因为最新代理普查（`governance/census/2026-09-26-proxy-5/`）里这两道渐变只靠它们精确命中，删掉设计变量覆盖率就会下降。2026-10-09 舍弃文档站「设计变量 · 组件值」页时整理（原来只有那个页面列得出它们）。

| 设计变量 | 取值 | 出处 | 为什么保留 |
|---|---|---|---|
| `product-main-image.dim-gradient-top` | `rgba(0,41,27,0) 69.41% → rgba(0,41,27,0.4) 84.12%` | 设计稿「商品主图区」主图压暗渐变第一层，角度 178.04°（Figma AJikPirZmrpaP59L6Gqhnn 25708:142881） | 普查里这道渐变（1 次）只靠它覆盖 |
| `product-main-image.dim-gradient-bottom` | `rgba(0,41,27,0.6) 13.12% → rgba(0,41,27,0) 33.97%` | 同一处的第二层，角度 176.21° | 普查里这道渐变（1 次）只靠它覆盖 |
