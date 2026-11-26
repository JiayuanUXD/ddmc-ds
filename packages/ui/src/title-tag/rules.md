# 标题前标签（TitleTag）使用规则

## 什么时候用

商品标题前的彩色业务标签（疯抢、预售、新品等），颜色和文字业务锁定，不可分离。

## 什么时候不用

- 商品图片上的角标 → 用 `商品图标签-单`（尚未迁移）
- 通用属性标注（产地、品类）→ 用 `Tag`
- 自定义文字+颜色的标签 → 用 `Tag`（本组件颜色和文字不可自定义）

## 变体选择

| `type` | 颜色 | 文字 | 使用场景 |
|------|------|------|---------|
| `frenzy` | 红色 | 疯抢 | 今日疯抢场景 |
| `presale` | 绿色 | 预售 | 预售商品 |
| `new` | 渐变绿 | 新品 | 新上架商品 |
| `trend` | 橙色 | 趋势 | 趋势爆款 |
| `momSelect` | 粉色 | 宝妈严选 | 母婴类目 |
| `dingdongPick` | 金色 | 叮咚心选 | 平台精选 |
| `meiQiLin` | 深红 | 美麒麟 | 品牌联名 |

**`size`：**

| 场景 | size |
|------|------|
| 商品卡片 | `small`（默认，10px） |
| 商品详情页 | `large`（12px） |

18px 商品标题的连用示例使用 `size="large"`，避免把默认 10px 小号标签与较大的标题混用。用户 2026-11-03 确认：该示例标题使用 type-header-18（18px/22px，字重 500），标签与标题通过 flex、items-center 垂直居中，以 gap-4 预留 4px。示例标签使用 !static 取消行内排版的 1px 基线微调，标题放入 min-w-0 的文字容器，允许自然换行。

## 决策：6 个业务色登记为组件设计变量，不用局部常量例外

`frenzy`/`trend`/`momSelect`/`dingdongPick`/`meiQiLin` 的背景色与「新品」渐变的两个色标，在色板里都没有精确对应的色阶（标注为「Figma 专属值 — 与色板无精确对应」）。本仓库的架构方案 §3.5 明确「不设局部常量例外：确实需要的特殊值，登记为组件值」，局部常量例外不是本仓库的规则。这 6 个取值已登记为 `packages/tokens/src/component/title-tag.json` 里的 `title-tag.color.frenzy`/`.trend`/`.baby`/`.select`/`.brand-darkred`/`title-tag.gradient.new`，组件内统一通过 `vars.titleTag.color.*`/`vars.titleTag.gradient.new` 引用，不出现字面量颜色。`presale`（预售）的绿色与品牌色完全一致（`#00B740`），引用 `color.brand.default`；两种文字色（白/深色）也都精确对应 `color.text.inverse`/`color.text.primary`，同样引用语义值，没有单独登记组件值。

## 示例

```tsx
import { TitleTag } from '@ddmc-ds/ui'

// 商品卡片标题前
<TitleTag type="frenzy" />
<TitleTag type="new" />

// 商品详情页
<TitleTag type="dingdongPick" size="large" />
```

## 常见误用

- 用 `TitleTag` 自定义文字颜色（此组件文字和颜色均业务锁定，不支持自定义，应用 `Tag`）
- 把 `Tag` 组件放在标题前（尺寸和视觉样式与 `TitleTag` 不同）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 自定义文字颜色的行内标签 | `Tag` |

## 组件状态：draft

视觉尚未与设计稿逐项核对：本组件源自阶段 1，阶段 1 没有产出属性级对照表（见
`docs/superpowers/reports/2026-09-25-phase1-acceptance.md`）。注意与同为标签族的 `Tag` 的区别：
`Tag` 在 Task 8 做了扩展（自定义色调/渐变）并产出了对照表（`task-8-report.md`「Tag（扩展部分）」），
因此已标 stable；`TitleTag` 没有被 Task 8 或任何后续任务改动过，仍然只有阶段 1 的实现，按
task-14-rulings.md 裁决 5「absence of evidence means draft」保持 draft。**升级为 stable 需要**：
补一份 `TitleTag` 各业务类型（疯抢/预售/叮咚甄选等）vs 设计稿「标题前标签」（Figma An7YbG0EWIpL2ha3r1Wd0B 2190:4487）的属性级对照表。

## 组件内边距（2026-11-03）

小号标题前标签的上下内边距使用 `title-tag.small-padding-y`（1.5px，引用 `dimension.1-5`），由现有公共间距迁移为组件变量；取值与浅色、深色外观均保持不变。

2026-11-17用户确认新品new标签在暗黑宿主下仍保留浅色样式；根节点固定data-theme=light。其他标签仍遵循其原有规则。
