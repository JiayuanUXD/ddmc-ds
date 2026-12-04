# 促销栏（PromoBar）使用规则

参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:142974。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。事件 `press`（无载荷）；`badge.style`（discount/surge/top）、`coupons[].style`（gold/red）都是英文键；`rows[].badge` 是行首 Tag，不是 CONVENTIONS §7 说的叠在图标上的角标；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜设计取值｜设计变量｜解析值｜是否一致」表）；本文件「视觉简化」与「决策：五个标签/券改用 Tag……的像素差异」写了简化与像素差异（P3-R13）；阶段 3 任务 8 报告 `docs/superpowers/reports/2026-09-28-phase3-evidence/task-8-report.md` 有改用 Tag 前后的像素对比，不是逐项对照表；
- (c) 示例：契约变体 1 个（default），示例 1 个（`promo-bar.demos.tsx:7`）；
- (d) 测试：点击——`packages/blocks/test/browser/blocks.test.tsx:313`（整卡 press）；另有卡片宽度用例 `:244`；点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:157`（`press`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次（接手 T4 修复轮 1）；
- 转为 stable 的条件：补逐项对照表。

## 什么时候用

商品详情页首屏的促销信息卡（活动/领券/榜单等多行），`content` 插槽第三个楼层，整卡可点击查看详情。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 想知道用户点了哪一行 → `press` 点的是整行，没有载荷，页面区分不了行
- 券样式 `style` 只有 `gold`、`red`，默认 `red`；`coupons` 默认 `[]`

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
| 膨胀/加价购类活动 | `surge` | 金色渐变标签；**`label` 需自带"膨胀 "前缀**（如`"膨胀 最高至8元"`），组件不在代码里硬编码"膨胀"两个字 |
| 榜单 | `top` | 金色渐变标签，通常 `label` 就是"TOP" |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `press` | 无 | 点击整卡（不是某一行） |

## 决策：`coupons[].style` 固定为对象形式，不做"字符串 = 红色券"简写

券统一用对象形式（`{ label, style }`，`style` 默认 `'red'`），不用"字符串或对象"的联合类型简写，
契约更简单、mock 数据更规整。

## 视觉简化

- **"膨胀"标签**：设计稿用金色渐变底 + 斜体粗体艺术字 + 火焰形箭头装饰。
  新实现简化为纯色渐变胶囊（`promo-bar.surge-bg` 组件值）+ 常规字重文字，去掉火焰箭头装饰图形——
  这是一段纯装饰性图形，且需要多个百分比坐标点才能用 `clip-path` 还原，性价比低。
  "膨胀"两个字本身通过 `label` 传入（见上面的决策），不再是组件内置的硬编码图形文字。
- **"TOP"/"膨胀"标签文字**：设计稿是斜体+粗体。新实现统一用常规字重、非斜体的 `type-standard-12`/
  `type-standard-11`——语义层没有 11/12px 的 medium 字重变体，新增专属组件值的收益太小（只影响
  两个小标签的装饰性字重），予以简化。
- **渐变方向**：`surge-bg`/`top-tag-bg` 已还原设计稿原始的 180deg（竖直）角度与真实色标位置
  （见 `packages/tokens/src/component/promo-bar.json`），不再统一按构建默认的 90deg 简化。

## 决策：五个标签/券改用 `Tag`（任务 8 裁决 3）后与手写实现的像素差异

任务 8 之前，"满折"/"膨胀"/"TOP"/两个优惠券都是本文件手写的 `<span>`（各自拼 `rounded-2`/`px-4`/
文字类名 + 内联 `background`/`border`）。任务 8 把它们全部换成 `<Tag tone={...} gradient={...}
size="18">`（`Tag` 的自定义色调/渐变扩展，见 `tag/rules.md`），颜色/渐变逐一对应，但**结构性数值
（圆角、水平内边距、部分标签的字号）跟原手写值不完全相等**，原因是 `Tag` 的 `size` 阶梯是它自己
Figma 组件的尺寸变体（`28`/`24`/`18`/`14` 各自绑定一套固定的 padding/radius/字号），不是为促销栏
这一个楼层单独定制的：

| 属性 | 原手写值 | `Tag size="18"` | 差异 |
|------|------|------|------|
| 高度 | `18px`（`size.18`，显式 `height`） | `18px`（`lineHeight 14 + paddingY 2×2` 算出） | 两者结果相等，无差异 |
| 圆角 | `rounded-2`（`radius.2` = 2px） | `radius.3` = 3px | +1px |
| 水平内边距 | `px-4`（`space.4` = 4px） | `space.6` = 6px | +2px（每侧） |
| 字号（满折/TOP/两个券） | `type-standard-12`（12px） | `type-standard-11`（11px，`Tag size="18"` 固定绑定） | -1px |
| 字号（膨胀） | `type-standard-11`（11px） | `type-standard-11`（11px） | 相等，无差异 |

`Tag` 没有一档 `size` 同时满足"18px 高度 + 2px 圆角 + 4px 内边距 + 12px 字号"——这四个数字凑不出
`Tag` 自己 Figma 组件的任何一个尺寸变体。这不是需要修的 bug，有两条独立的路都不走，理由并不相同
（fix round 1 #4，ruling P3-R13，controller 更正）：

- **不新增一档 `size`，理由是 Figma 溯源性，不是"加了会破坏基准图"**：`Tag`（标签）恰好 4 档尺寸
  ——`28`/`24`/`18`/`14`（见 `packages/ui/src/tag/rules.md` 的 `size` 小节），每一档都对应 Figma 组件的一个
  真实尺寸变体。促销栏这里的旧手写值（内边距 4、圆角 2、字号 12）
  从一开始就不是这 4 个官方变体中的任何一个——它是阶段 1 手写实现时自造的一次性数值，不是"曾经
  存在、现在弄丢了"的第 5 个 Figma 变体。给 `Tag` 加一档新尺寸本身是纯增量操作，不会动到、也不会
  改变现有 4 档的行为，*不会*让 `Tag` 已有的基准图发生任何变化——真正的理由是：新增一档只为了凑
  这组从来没有 Figma 出处的数字，会破坏"`Tag` 的每一档尺寸都对应一个真实 Figma 变体"这个约定本身，
  以后任何想复用 `Tag` 又数值对不上的楼层都能以同样的理由再造一档，`size` 阶梯会失去它本该有的
  溯源意义。
- **不修改 `Tag` 现有 `size="18"` 的 padding/radius/字号**：这条的理由才是基准图——`size="18"` 是
  `Tag` 自己已经登记、已经有截图基准的尺寸变体，改它的数值会直接改变 `Tag` 自己的基准图（`tag-*`
  系列 8 张），违反"既有 `Tag` 基准图不应变化"的约束，与是否有 Figma 出处无关。

两条理由都成立，因此选择接受这个小的、有据可查的像素差异，而不是新增一档 `Tag` 尺寸或改动 `Tag`
现有尺寸。

**实测影响**：`promo-bar-default` 截图基准的 2542 个像素（约 6%）随之改变，肉眼可见但不明显——
标签整体略宽（内边距 +2px/侧）、圆角略更圆（+1px）、"满折"/"TOP"/两个优惠券的文字略小
（-1px，"膨胀"不受影响）；已更新该基准图，任务报告里有放大前后对比图。`template-secondary-*`
（把促销栏拼进商详首屏整页的模板示例）截图基准**没有变化**——同样的差异按比例落在整页截图里，
没有超出截图比对工具的容差。

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.PromoBar.render(
  { rows: [{ title: '活动', badge: { label: '满折', style: 'discount' }, text: '第2件立享7.5折', coupons: [] }] },
  demoBlockContext('promo-1'),
)
```
