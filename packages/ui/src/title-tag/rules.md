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

## 决策：6 个业务色仍是局部常量，不进 tokens 包

`frenzy`/`trend`/`momSelect`/`dingdongPick`/`meiQiLin` 的背景色与「新品」渐变的两个色标，在色板里都没有精确对应的色阶（ddds 源码本身就注释「Figma 专属值 — 与色板无精确对应」）。按 `CLAUDE.md` 的例外条款与 `packages/tokens/README.md` 里为这个组件写好的迁移计划，这 6 个颜色继续在组件顶部定义为局部常量，不登记进 `packages/tokens`。`presale`（预售）的绿色与品牌色完全一致（`#00B740`），已改为引用 `color.brand.default`；两种文字色（白/深色）也都精确对应 `color.text.inverse`/`color.text.primary`，同样已改为引用语义值，没有跟着一起做成局部常量。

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
