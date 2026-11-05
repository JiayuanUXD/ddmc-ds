# 购物车按钮（CartButton）使用规则

## 什么时候用

商品卡片右下角的加购入口，首次加购场景专用。

## 什么时候不用

- 已在购物车中调整数量 → 用 `Stepper variant="shopping"`
- 页面/弹窗的主次操作按钮 → 用 `Button`

## 变体选择

**`size`（尺寸）：** 抽象尺寸名，不是 px 字面量（与 `Button` 的 `size` 命名约定一致，见下方"决策"）。

| 卡片类型 | size | 对应直径 |
|---------|------|---------|
| 大尺寸商品卡片（首页推荐、搜索结果） | `large`（默认） | 26px |
| 中尺寸商品卡片（分类列表） | `medium` | 22px |
| 小尺寸商品卡片（紧凑列表、横向滚动） | `small` | 18px |

**`state`（按钮状态，与 `disabled` 正交，CONVENTIONS.md §6）：**

| 商品状态 | state / disabled |
|---------|-------|
| 正常可购买 | `state="default"`（绿色实心，默认） |
| 缺货但可预购/到货提醒 | `state="out-of-stock"`（白底灰描边） |
| 不可购买且无操作（下架、超出配送范围） | `disabled`（灰色，禁用，与 `state` 无关） |

不可选中原来是 `state` 枚举的第三个成员，本轮改成独立的 `disabled` 布尔值（跟 `Switch`/`Stepper`/
`Input` 等组件的既有约定统一）：视觉/无障碍名称/是否触发 `onPress` 与旧版 `state="disabled"` 完全
一致，只是不再占用 `state` 的取值空间。

## 关键 Props

- `badge`：Badge 数据形状（`{ type?, count?, max?, showZero?, text? }`，CONVENTIONS.md §7，与
  `NavBar`/`AddToCartBar`/`TabBar` 统一）；不传不显示；加购后即时更新由调用方负责，组件不内置购物车状态
- `disabled`：不可选中，灰色填充，不触发 `onPress`，原生 `disabled`；默认 `false`
- `aria-label`：图标按钮没有可读文字，默认按 `state` 给出中文名（`default` = "加入购物车"，`out-of-stock` = "到货提醒"，与是否 `disabled` 无关），可覆盖

## 交互行为

- **加购动画**：点击加购的抛物线"飞入购物车"动画由页面层实现，本组件不含
- **`out-of-stock`**：点击用于订阅"到货提醒"，不是直接加购——`onPress` 照常触发，具体动作（弹出订阅弹窗等）由调用方根据 `state` 自行判断，不是禁用态（`disabled` 才会拦截点击）
- **多规格商品**：点击不应直接加购，而是弹出规格选择（半屏，由调用方实现）——这不是本组件的职责，调用方把对应的弹出逻辑接到 `onPress`
- **加购成功后**：导购链路中当前商品数量 > 0 时切换为 `Stepper variant="shopping"`；减至 0 时由业务层恢复 `CartButton`。购物车页的数量调整使用 `Stepper variant="shopping"`

## 决策：`size` 用抽象尺寸名，不是 Figma 变体的 px 字面量

Figma variant「尺寸」直接用 `26px`/`22px`/`18px` 作为取值。这类字符串整体就是一个 CSS 长度字面量，会被 `pnpm lint:tokens` 的 `TL_LENGTH` 规则拦下（"禁止写死尺寸或数值"，扫描不区分这是真正的样式值还是一个刚好长得像长度的枚举标签）。按 `Button` 的 `size`（`xlarge`/`large`/`medium`/`small`，同样是把 Figma 变体名改写成抽象英文标识符，不是照抄字面量）的既有约定，这里改用 `large`/`medium`/`small`——变体本身（三个物理尺寸）完全跟随设计稿，只是标识符改写为不触发写死数值检查、也更符合代码习惯的形式。

## 当前视觉依据：Figma 原始加购 icon（2026-11-04）

来源：[加购 icon](https://www.figma.com/design/Uj1oD0tCaUB7X71nbJKpWw?node-id=1-35)，Figma Uj1oD0tCaUB7X71nbJKpWw 1:35，已通过 MCP 只读核对。

- 按钮原生尺寸 26/22/18px；背景直接使用设计文件导出的连续曲线，不用近似圆角重绘。缺货态使用原始 0.5px 描边轮廓。
- 购物车图标使用原生 16/14/11px SVG，通过共享 Icon 渲染，不缩放其它尺寸替代。
- 大号图标通常位于 (5,5)，禁用态为 (4.5,5)；中号为 (4,4)；小号为 (3,3.5)。位置按父级尺寸换算为百分比，登记在 layers.ts。
- 角标为 12px，顶部超出 3px。中号缺货及禁用态右侧超出 2px，其余右侧超出 3px；文字底部内距 1px。
- 默认填充 #01C435、禁用填充 #CCCCCC、缺货描边 #DCDCDC；夜间继续消费已有的组件及语义颜色。原始 SVG 文件保持原样，渲染时绑定主题颜色。

「三种尺寸与状态」示例展示 9 种组合，各带数量 1 的角标；真实使用中 badge 由调用方传入，不默认显示数量。

## 缺货态背景与主题

原始 SVG 同时保留白色填充和灰色描边。渲染时 fill 绑定 color.bg.card，stroke 绑定 cart-button.oos-stroke，保持原始轮廓和原生尺寸，随浅深色主题变化。

## 无障碍名称

图标按钮没有可读文字，`aria-label` 默认按 `state` 给出：

| state | 默认 aria-label |
|-------|-----------------|
| `default` | "加入购物车"（`disabled` 时同样是这个文案） |
| `out-of-stock` | "到货提醒"（与 `AddToCartBar` 的 `outOfStock` 态按钮文案一致，见 `add-to-cart-bar/rules.md`） |

需要不同上下文文案时（如收藏夹场景），通过 `aria-label` 覆盖。

## 决策：触控热区（Track B：CONVENTIONS.md §8）

三档尺寸（26/22/18px）都小于 `size.touch.min`（44px）——final-review.md I5 点名"CartButton 是
商品卡片上的主操作按钮，却没有触控热区"，本轮补齐。`Pressable` 上叠加 `hit-area-min` 工具类（居中
透明 `::before`，`max(100%, var(--size-touch-min))`），四周对称扩展到 44×44，不需要按 `size` 分支
写不同的扩展量——每一档各自的扩展量（large 每侧 9px、medium 11px、small 13px）都由 `max()` 按按钮
实际渲染尺寸自动算出。购物车数量角标（`badge`）是 `Pressable` 内部的子节点，热区扩展不影响角标的
视觉位置。

```tsx
import { CartButton } from '@ddmc-ds/ui'

// 正常商品（size 默认 large=26px）
<CartButton badge={{ count: cartCount }} onPress={handleAdd} />

// 缺货
<CartButton state="out-of-stock" onPress={handleNotify} />

// 不可购买
<CartButton disabled />

// 小尺寸商品卡片（紧凑列表）
<CartButton size="small" badge={{ count: cartCount }} onPress={handleAdd} />
```

## 常见误用

- 已加购后继续展示 `CartButton` 而不切换为加减号组件（加购后应切换状态）
- 把 `CartButton` 用在页面底部做主操作（应用 `Button`）
- 尺寸与卡片尺寸不匹配（大卡片用 `small`，视觉比例失调）
- `state="out-of-stock"` 时当成禁用态处理、不接 `onPress`：这个状态仍然可点击，只是语义变成"订阅到货提醒"

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 购物车内已加购数量调整 | 加减号组件（尚未迁移） |
| 页面/弹窗主操作 | `Button` |

## 间接使用的设计变量

原生 SVG 的描边通过渲染时替换字符串绑定 CSS 变量，静态使用清单无法解析该绑定。

| 变量 | 取值 | 用途 |
|---|---|---|
| `cart-button.oos-stroke` | `#DCDCDC` | 缺货加购 SVG 的描边；CartButton 渲染时使用 var(--cart-button-oos-stroke) |
