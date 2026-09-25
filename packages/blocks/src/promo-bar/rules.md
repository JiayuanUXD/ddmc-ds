# 促销栏（PromoBar）使用规则

参考：ddds `src/blocks/促销栏/index.tsx`（Figma 25708:142974）。

## 什么时候用

商品详情页首屏的促销信息卡（活动/领券/榜单等多行），`content` 插槽第三个楼层，整卡可点击查看详情。

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `rows` | `Row[]`（必填） | `promo.rows` | 每行一条促销信息 |

`Row` 形状：

| 字段 | 类型 | 说明 |
|------|------|------|
| `title` | `string` | 行标题，如"活动""领券""榜单" |
| `badge` | `{ label; style: 'discount' \| 'surge' \| 'top' }`（可选） | 行首标签 |
| `text` | `string`（可选） | 行文案 |
| `coupons` | `{ label; style: 'gold' \| 'red' }[]`（默认 `[]`） | 券列表 |

`badge.style`：

| 场景 | style | 说明 |
|------|------|------|
| 满折/多件优惠 | `discount` | 红底白字实心标签 |
| 膨胀/加价购类活动 | `surge` | 金色渐变标签；**`label` 需自带"膨胀 "前缀**（如`"膨胀 最高至8元"`），组件不再像 ddds 那样在代码里硬编码"膨胀"两个字 |
| 榜单 | `top` | 金色渐变标签，通常 `label` 就是"TOP" |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `press` | 无 | 点击整卡（不是某一行），与 ddds 一致 |

## 决策：`coupons[].style` 固定为对象形式，不做 ddds 的"字符串 = 红色券"简写

ddds 的券字段是 `z.union([z.string(), z.object({文字,样式})])`，字符串简写默认红色券。新实现统一用
对象形式（`{ label, style }`，`style` 默认 `'red'`），去掉联合类型简写，契约更简单、mock 数据更规整。

## 视觉简化

- **"膨胀"标签**：ddds 用金色渐变底 + 斜体粗体艺术字 + 火焰形箭头贴图（`clip-path` 绘制）。
  新实现简化为纯色渐变胶囊（`promo-bar.surge-bg` 组件值）+ 常规字重文字，去掉火焰箭头装饰图形——
  这是一段纯装饰性图形，且需要多个百分比坐标点才能用 `clip-path` 还原，性价比低。
  "膨胀"两个字本身通过 `label` 传入（见上面的决策），不再是组件内置的硬编码图形文字。
- **"TOP"/"膨胀"标签文字**：ddds 是斜体+粗体。新实现统一用常规字重、非斜体的 `type-standard-12`/
  `type-standard-11`——语义层没有 11/12px 的 medium 字重变体，新增专属组件值的收益太小（只影响
  两个小标签的装饰性字重），予以简化。
- **渐变方向**：`surge-bg`/`top-tag-bg` 已还原 ddds 原始的 180deg（竖直）角度与真实色标位置
  （见 `packages/tokens/src/component/promo-bar.json`），不再统一按构建默认的 90deg 简化。

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.PromoBar.render(
  { rows: [{ title: '活动', badge: { label: '满折', style: 'discount' }, text: '第2件立享7.5折', coupons: [] }] },
  demoBlockContext('promo-1'),
)
```
