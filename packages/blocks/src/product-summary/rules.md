# 首屏信息区（ProductSummary）使用规则

参考：ddds `src/blocks/首屏信息区/index.tsx`（Figma 首屏模块+心智腰封 25708:142904）。内部复用
`@ddmc-ds/biz` 的 `MindBelt`（心智腰封）与 `Price`（价格），以及 `@ddmc-ds/ui` 的 `Tag`（角标/时令标签）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。事件 `beltPress`（无载荷）、`specPress`（载荷 `{ spec }`）；参数 `badge` 是价格行右侧 Tag 的文字，不是 CONVENTIONS §7 说的叠在图标上的角标；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜ddds 文件:行｜设计变量｜解析值｜是否一致」表）；本文件「视觉简化」写了规格默认头像与真诚卡行高的处理；
- (c) 示例：契约变体 2 个（default、minimal），示例 2 个（`product-summary.demos.tsx:7`、`:39`），一一对应；
- (d) 测试：点击——`packages/blocks/test/browser/blocks.test.tsx:185`（beltPress）、`:201`（specPress 载荷）；点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:154`、`:155`（`beltPress`、`specPress` `{ spec: '元气绿洲0蔗糖红豆薏米水 680g/杯' }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4 修复轮 1）；
- 转为 stable 的条件：补逐项对照表。内部用到的 MindBelt、Price 也还是 draft。

## 什么时候用

商品详情页首屏的心智腰封 + 白色信息卡，紧跟在 `ProductGallery` 之后，`content` 插槽第二个楼层。

## Props 与期望的 mock 路径

全部路径以 `product.summary.*` 为前缀（`product.json` 内按楼层分区，`gallery`/`summary` 两段）：

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `beltLabel` | `string`（必填） | `product.summary.beltLabel` | 传给 `MindBelt` 的 `label` |
| `relatedSpecs` | `{ name; image?; selected? }[]`（默认 `[]`） | `product.summary.relatedSpecs` | 横向滚动规格胶囊；无 `image` 时显示默认圆形占位图标 |
| `price` | `string`（必填） | `product.summary.price` | 传给 `Price` 的 `value` |
| `unit` | `string`（必填） | `product.summary.unit` | 传给 `Price` 的 `unit` |
| `extraPrice` | `string`（可选） | `product.summary.extraPrice` | 传给 `Price` 的 `extra` |
| `badge` | `string`（可选） | `product.summary.badge` | 价格行右侧营销角标，用 `Tag variant="outline" color="red" size="18"` |
| `seasonalTag` | `string`（可选） | `product.summary.seasonalTag` | 标题前实心标签，用 `Tag variant="solid" color="green" size="18"` |
| `title` | `string`（必填） | `product.summary.title` | 商品标题 |
| `sellingPoint` | `string`（可选） | `product.summary.sellingPoint` | 卖点文案 |
| `harvestDate` | `string`（可选） | `product.summary.harvestDate` | 采摘信息小胶囊 |
| `expiryDate` | `string`（可选） | `product.summary.expiryDate` | 保质期信息小胶囊 |
| `attributes` | `{ value; name }[]`（默认 `[]`） | `product.summary.attributes` | 基础信息泳道（产地/推荐理由等） |
| `sincerityCard` | `string`（可选） | `product.summary.sincerityCard` | 真诚卡文案 |
| `sincerityCardHighlight` | `string`（可选） | `product.summary.sincerityCardHighlight` | 真诚卡文案中需要绿色强调的子串 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `beltPress` | 无 | 点击心智腰封（`MindBelt` 整条），与 ddds `点击腰封` 对应 |
| `specPress` | `{ spec: string }` | 点击某个关联规格胶囊，`spec` 为该规格的 `name`，与 ddds `点击规格`（载荷 `{ 名称 }`）对应 |

fix round 1 之前的版本认为任务书事件清单未列出 `ProductSummary` 就是有意省略，因此没有给规格胶囊/
心智腰封接事件——复核认定这是遗漏（ddds 原实现就有这两个事件），已按 ddds 补齐并接线：规格胶囊
（已经是 `Pressable`）现在真正调用 `onPress`；`MindBelt` 传入 `onPress={() => ctx.emit('beltPress')}`。

## 视觉简化

- **规格默认头像**：ddds 用两张叠放的 SVG（白色描边圆「规格图-底」+ 灰色图标「规格图-图标」）。
  新实现只保留图标 SVG（`assets/spec-avatar-icon.svg`），白色圆形底改用 `bg-card + rounded-full`
  画出（`product-summary.spec-avatar-size` 组件值控制直径），视觉等价，少一个资源文件。
- **真诚卡文案行高**：ddds 是 14px/22px；语义层最接近的 `text.paragraph.14` 是 14px/18px。
  为保持像素级还原，登记了组件值 `product-summary.sincerity-card-text`（14/22 regular）而不是
  直接复用语义值——细节见该 token 的 `$description`。
- 其余数值（真诚卡区域"40 高"、基础信息泳道"66 高"、规格胶囊"33 高"、默认头像"29 直径"、
  右侧渐隐"43 宽"）均已通过组件值或既有设计变量还原，没有丢失。

## 常见误用

- 把 `ProductSummary` 放进 `footer` 插槽 → 只放 `content`
- 自己再包一层判断"没有真诚卡就不渲染卡片区域" → 组件内部已按 `sincerityCard` 是否存在条件渲染

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.ProductSummary.render(
  { beltLabel: '有机汇', price: '38.76', unit: '/份', title: '有机白萝卜 500g/份', relatedSpecs: [], attributes: [] },
  demoBlockContext('summary-1'),
)
```

## 触控热区

规格胶囊在 `overflow-x-auto` 行里，腰封「有机汇」在 `overflow-hidden` 的 52px 腰封内，下沿又被上叠的信息卡盖住。纵向扩到 44px 会被裁掉或点到标题（CONVENTIONS §8.4）。这两类目标保持视觉高度（胶囊约 14–33px，腰封入口约 14px），横向都超过 44px。探针见 `touch-targets.test.tsx`。

## 已登记、尚未使用的设计变量

下面这条组件值登记在 `packages/tokens/src/component/home-hero-info.json`——组名沿用 ddds「首屏信息区」的旧叫法，没有同名组件（普查的 `census/proxy/config.json` 把「首屏信息区」同时归到 `home-hero-info` 与 `product-summary`），路径不改名。本楼层的规格胶囊文字没有用它，所以本页「设计变量」一节（只列实现真正用到的）里没有它。保留是因为最新代理普查（`governance/census/2026-09-26-proxy-5/`）里这个文字样式只靠它精确命中，删掉设计变量覆盖率就会下降。2026-10-09 舍弃文档站「设计变量 · 组件值」页时整理（原来只有那个页面列得出它）。

| 设计变量 | 取值 | 出处 | 为什么保留 |
|---|---|---|---|
| `home-hero-info.spec-chip-text` | `13px/16px · 字重 400` | ddds「首屏信息区」关联规格胶囊未选中态文字（src/blocks/首屏信息区/index.tsx 第 61–62 行） | 普查文字样式 13px/16px、字重 400（1 次）只靠它覆盖 |
