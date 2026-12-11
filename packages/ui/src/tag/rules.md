# 标签（Tag）使用规则

## 什么时候用

行内文字标签，标注商品/菜谱的属性、状态、来源等信息。

## 什么时候不用

- 叠加在图标/头像上的角标 → 用 `Badge`
- 商品标题前的彩色业务标签（疯抢/预售等）→ 用 `TitleTag`
- 商品图片角标 → 采用已经核对过的商品卡片业务实现；不使用已删除的六色商品图标签

## 变体选择

**`variant`（类型）：**

| 视觉需求 | variant |
|---------|------|
| 轻量标注（产地、品类、特性） | `basic`（浅底+彩色文字，默认） |
| 强调标注（促销、新品、限时） | `solid`（主色填充+白字） |
| 次要强调，不遮挡背景 | `outline`（透明+实线描边） |
| 非正式/预告性质 | `dashed`（透明+虚线描边） |

**`color`（颜色）：**

| 语义 | color |
|------|------|
| 积极/正常（新鲜、自营、有货） | `green`（默认） |
| 紧迫/促销（促销、限时、缺货） | `red` |
| 信息/特殊（预售、冷冻、进口） | `blue` |
| 普通属性 | `neutral` |

**`size`（尺寸）：**

| 场景 | size |
|------|------|
| 详情页大标签、强调展示 | `28` |
| 卡片标准标签 | `24`（默认） |
| 紧凑卡片、标题行内 | `18` |
| 极小空间、副文本行内 | `14` |

**`pill`：** 为 `true` 时为胶囊形。尺寸 `24`/`18`/`14` 胶囊比直角多 2px 水平内边距；尺寸 `28` 胶囊与直角同为 12px 内边距（Figma 实测），不额外加宽。

## 自定义色调与渐变（`tone`/`gradient`）

`variant`/`color` 是 Figma 组件自带的 4×4 预设矩阵，覆盖不了页面里所有"一次性"的颜色需求——比如
促销栏的"满折"标签是品牌红的一个特定色阶（`color.red.400`，不是预设 `red` 用的
`color.status.error`），"膨胀"/"TOP" 标签是渐变底 + 描边 + 自定义文字色的组合，四个预设变体
（`basic`/`solid`/`outline`/`dashed`）里都不存在"渐变 + 描边"这种组合。

**API：**

```ts
tone?: { bg?: ColorTokenPath; border?: ColorTokenPath; text: ColorTokenPath }
gradient?: GradientTokenPath
```

- 三个字段的取值必须是**已登记的设计变量路径**（如 `"color.brand.default"`、`"promo-bar.discount-bg"`），
  不接受任意字符串或字面量颜色值。校验分两层，覆盖不同的输入来源（fix round 2，ruling P3-R17：typed
  token paths）：
  - **TSX 源码里的字面量**（组件/楼层/demos 源码里直接写的 `tone`/`gradient`，如下面促销栏示例）：
    `TagTone.bg`/`border`/`text` 的类型是 `ColorTokenPath`，顶层 `gradient` 的类型是
    `GradientTokenPath`——两者是 `@ddmc-ds/tokens` 按 `$type` 生成的字符串字面量联合
    （`packages/tokens/dist/index.d.ts`，随 `pnpm tokens:build` 更新），路径不存在或 `$type` 不匹配
    （如把渐变路径传给 `tone.bg`）在编译期（`pnpm typecheck`）直接报错，零运行时开销，覆盖全部真实
    TSX 调用方——见 `packages/ui/test/tag-token-path-types.test.ts` 的类型级测试。
  - **不是 TSX 字面量的场景**（page.json 里的字符串值、契约 `variants`/demos 这类被 zod 解析成运行时
    值、不经过 TypeScript 类型检查的数据）：`tagContract` 的 zod schema（`tokenPathSchema`）只做
    **语法**校验（点号分隔的小写短横线路径，fix round 1 #2，ruling P3-R16），不查清单；存在性/
    `$type` 校验由 node 端 `isTokenOfKind`（`@ddmc-ds/tokens/manifest`）兜底，
    `packages/ui/test/tag.test.tsx` 对 `tagContract.variants` 逐条调用验证——两层校验覆盖的是不同的
    输入来源，不是重复实现同一件事。
  这样才能在 page.json 里用字符串描述颜色，同时不引入写死的 hex 值。
- 传入 `tone` 或 `gradient` 后，`variant`/`color` **完全不生效**——颜色路径直接决定背景/描边/文字，
  不再套用 `variantStyle` 的 basic/solid/outline/dashed 语义。
- `gradient` 与 `tone.bg` 同时存在时 `gradient` 优先（背景改为渐变）；只需要纯色背景时用
  `tone.bg`，不需要同时传 `gradient`。
- `tone.border` 存在时渲染 0.5px 实线描边，颜色取该字段的值——没有"传 border 但用虚线"的选项
  （自定义色调目前只支持实线，见下方决策）。
- `size`/`pill` 继续正常生效（尺寸阶梯与颜色是两个独立的轴）。

**什么时候用预设（`variant`/`color`），什么时候用自定义色调（`tone`/`gradient`）：**

| 场景 | 用哪个 |
|------|------|
| 颜色语义落在"积极/紧迫/信息/中性"四选一 | 预设 `color`（`green`/`red`/`blue`/`neutral`），跟随设计系统的语义色演进 |
| 页面/楼层有一个 Figma 精确指定、预设四色都对不上的具体色阶 | 自定义 `tone`（如 `promo-bar.discount-bg` 是 `color.red.400`，不是预设 `red` 的 `color.status.error`） |
| 需要渐变背景 | 自定义 `gradient`（预设变体都是纯色，没有渐变选项） |
| 需要"渐变/纯色 + 描边 + 独立文字色"这种预设四个变体都拼不出的组合 | 自定义 `tone`（+`gradient`） |

**示例（促销栏真实用法）：**

```tsx
// 促销栏"满折"标签：品牌红的特定色阶 + 反色文字，不是预设 red
<Tag tone={{ bg: 'promo-bar.discount-bg', text: 'color.text.inverse' }} size="18">满折</Tag>

// 促销栏"膨胀"标签：金色渐变底 + 描边 + 专属文字色，四个预设变体都覆盖不了
<Tag gradient="promo-bar.surge-bg" tone={{ border: 'promo-bar.surge-border', text: 'promo-bar.surge-text' }} size="18">
  膨胀 最高至8元
</Tag>
```

## 决策：自定义色调的描边固定为实线

预设的 `outline`/`dashed` 两个变体分别对应实线/虚线描边；自定义 `tone.border` 只支持实线，没有
对应 `dashed` 的选项。目前所有需要自定义描边的真实场景（促销栏的膨胀标签、金色/红色优惠券）用的
都是实线 hairline（与 `outline`/`dashed` 同一个 `size['0-5']` 描边宽度），还没有出现"自定义色调 +
虚线"的真实需求；等出现时再扩展，不提前加一个没有消费方的开关。

## 示例

```tsx
import { Tag } from '@ddmc-ds/ui'

<Tag variant="basic" color="green" size="24">自营</Tag>
<Tag variant="solid" color="red" size="24">限时抢</Tag>
<Tag pill>胶囊标签</Tag>
```

## 常见误用

- 把 `Tag` 用在标题前替代 `TitleTag`（视觉样式完全不同，且 `TitleTag` 的颜色与文案是业务锁定的）
- 未核对业务设计就把通用标签叠加到商品图片上
- 颜色写死 hex 而不用 `color`/`tone` 参数
- 用 `tone`/`gradient` 传入任意字符串或字面量颜色——TSX 里必须是已登记、`$type` 匹配的设计变量路径
  字面量，`ColorTokenPath`/`GradientTokenPath` 会在编译期拒绝；非 TSX 场景由契约的语法校验 + node 端
  `isTokenOfKind` 兜底（见上方「自定义色调与渐变」一节）
- 预设 `color` 能覆盖的语义场景也用 `tone`（增加不必要的自定义色调维护成本，见上方选择表）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 商品标题前业务标签 | `TitleTag` |
| 商品图片上角标 | 已核对设计的商品卡片业务实现 |
| 数字/红点角标 | `Badge` |

## 已登记、尚未使用的设计变量

ProductImageTag 的六色标签组件已于 2026-11-05 删除：未核实其六种样式与实际设计稿逐一对应，也没有实际商品页面调用。以下变量仅为保留历史代理普查的取值覆盖而暂存，不表示已经验证的业务规范，不作为新设计或 AI 生成的推荐。后续核实来源及替代关系后再清理。

| 变量 | 取值 | 保留原因 |
|---|---|---|
| `product-image-tag.bg-green` | `#52C41A` | 历史普查覆盖，来源待核实 |
| `product-image-tag.bg-orange` | `#FF6B35` | 历史普查覆盖，来源待核实 |
| `product-image-tag.bg-pink` | `#FF4D7E` | 历史普查覆盖，来源待核实 |
| `product-image-tag.bg-yellow` | `#FFBB33` | 历史普查覆盖，来源待核实 |
| `product-image-tag.border-gray` | `#D9D9D9` | 历史普查覆盖，来源待核实 |
| `product-image-tag.border-red` | `#FF4D4F` | 历史普查覆盖，来源待核实 |
| `product-image-tag.text` | `10px/10px · 字重 500` | 历史普查覆盖，来源待核实 |
| `product-image-tag.text-gray` | `#8C8C8C` | 历史普查覆盖，来源待核实 |
| `product-image-tag.text-red` | `#FF4D4F` | 历史普查覆盖，来源待核实 |

## speech 非对称促销角标

Figma fucM4mOhsEJgHxHLEqcnhd 8259:99454：左上7px按吸附规则复用radius.6（差1px），左下直角；右侧12px圆角以标签尺寸的一半实现半圆，避免14px高的标签因上下圆角总和超出高度而触发CSS全角等比缩小。普通与pill轮廓不变。
搜索发现页 `28-search`：高度28、横向9、12/14文字、6圆角，来源 Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:216981，复用现有尺寸/间距/文字变量。大字版沿用28档14/16。

image-corner使用6/1/6/1四个圆角长属性；不能再同时写borderRadius:undefined，避免React清理简写属性时清除左上圆角。

## 提单支付标签

size="20" 使用11/14文字、6横向与3纵向内边距、6圆角及20高，支持新提单支付宝代金券标签（Figma usBvCSYldbv2uJ3lINQbgm 5927:33113）。配色复用信息蓝文字、浅底与描边，不改既有尺寸。
