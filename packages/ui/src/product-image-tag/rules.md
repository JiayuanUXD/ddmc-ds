# 商品图标签-单（ProductImageTag）使用规则

视觉来源：ddds `src/components/商品图标签-单/`（只读）。ddds 源码没有标注 Figma 节点 id。

## 什么时候用

叠加在商品图片上的单个颜色底标签（角标、浮层文字），如"限时抢""自营""已售罄"。

## 什么时候不用

- 商品标题旁的行内标签（不叠加在图片上）→ 用 `Tag`
- 商品标题前的彩色业务标签（疯抢/预售等）→ 用 `TitleTag`
- 图标/头像上的数字/红点角标 → 用 `Badge`

## 变体选择

**`tone`（色调）：** 1:1 对应 ddds 的 6 个「类型」变体，不合并、不改语义。

| 场景 | tone |
|------|------|
| 促销、抢购、紧迫 | `pink`（粉红底 + 白字） |
| 特色、买过 | `orange`（橙色底 + 白字） |
| 活动、奖励 | `yellow`（黄色底 + 白字） |
| 自营、新鲜 | `green`（绿色底 + 白字） |
| 次要状态标注 | `red`（白底 + 红色描边 + 红字） |
| 中性状态（下架、已售罄） | `gray`（白底 + 灰色描边 + 灰字） |

## 定位

组件本身不定位（不设 `position`），叠加到图片上由调用方通过 `className`/`style` 绝对定位，如：

```tsx
<div className="relative">
  <img src={cover} />
  <ProductImageTag tone="pink" className="absolute top-4 left-4">限时抢</ProductImageTag>
</div>
```

## 示例

```tsx
import { ProductImageTag } from '@ddmc-ds/ui'

<ProductImageTag tone="pink">限时抢</ProductImageTag>
<ProductImageTag tone="green">自营</ProductImageTag>
<ProductImageTag tone="gray">已售罄</ProductImageTag>
```

## ddds 对比

来源：ddds `src/components/商品图标签-单/商品图标签-单.tsx`。

| 属性 | ddds 取值（file:line） | 新 token | 解析值 | 匹配 |
|------|------|------|------|------|
| 高度 | `16`（第 28 行 `h-[16px]`） | `size.16` | 16px | ✅ |
| 水平内边距 | `4`（第 28 行 `px-[4px]`） | `space.4` | 4px | ✅ |
| 圆角 | `2`（第 30 行 `rounded-[2px]`） | `radius.2` | 2px | ✅ |
| 文字 | 10px / leading-none(10px) / medium（第 29 行 `text-[10px] font-medium leading-none`） | `product-image-tag.text` | 10px/10px/500 | ✅ |
| pink 底色 | `#FF4D7E`（第 10 行） | `product-image-tag.bg-pink` | #FF4D7E | ✅ |
| orange 底色 | `#FF6B35`（第 11 行） | `product-image-tag.bg-orange` | #FF6B35 | ✅ |
| yellow 底色 | `#FFBB33`（第 12 行，阶段 2 任务 5 预登记时漏收，本任务补齐） | `product-image-tag.bg-yellow` | #FFBB33 | ✅ |
| green 底色 | `#52C41A`（第 13 行） | `product-image-tag.bg-green` | #52C41A | ✅ |
| pink/orange/yellow/green 文字色 | 白（`text-white`，第 10-13 行） | `color.text.inverse` | #FFFFFF | ✅ |
| red 文字/描边色 | `#FF4D4F`（第 14 行） | `product-image-tag.text-red`/`border-red` | #FF4D4F | ✅ |
| gray 文字色 | `#8C8C8C`（第 15 行） | `product-image-tag.text-gray` | #8C8C8C | ✅ |
| gray 描边色 | `#D9D9D9`（第 15 行） | `product-image-tag.border-gray` | #D9D9D9 | ✅ |
| red/gray 底色 | 白（`bg-white`，第 14-15 行） | `color.bg.card` | #FFFFFF | ✅ |
| red/gray 描边宽度 | Tailwind `border` 默认宽度 1px（第 14-15 行） | `size.1` | 1px | ✅ |

## 决策：不复用 `Tag`

`ProductImageTag` 与 `Tag` 都是"色底 + 文字"的行内标签，形状上看似可以让 `ProductImageTag` 内部
调 `<Tag tone={...}>` 实现。没有这样做，原因是两者的盒模型完全不是同一套数值，套用 `Tag` 的任何
一档 `size` 都会失真：

| 属性 | ProductImageTag（ddds 字面量） | `Tag size="14"`（最接近的一档） |
|------|------|------|
| 高度 | 16px | 14px（由 lineHeight 12 + paddingY×2 算出） |
| 水平内边距 | 4px | 3px |
| 圆角 | 2px | 3px |
| 文字 | 10px / leading-none(10px) / **medium** | `type-standard-10`：10px / **12px** / **regular** |

行高、字重都对不上，勉强套用会让"限时抢"这类标签比 ddds 原图更高、字更细。因此
`ProductImageTag` 保持独立组件（与 `TitleTag` 不复用 `Tag` 是同一类决策），直接使用自己的
`product-image-tag.*` 组件值。

## 常见误用

- 把商品图片上的角标写成行内 `Tag`（缺少图片叠加的定位/尺寸约定）
- 色调写死 hex 而不用 `tone` 参数
- 用 `red`/`gray` 之外的白底描边表达其它语义（这两个是 ddds 锁定的固定用法，不是任意可扩展的描边色）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 商品标题旁行内标注 | `Tag` |
| 商品标题前业务标签 | `TitleTag` |
| 图标/头像数字角标 | `Badge` |
