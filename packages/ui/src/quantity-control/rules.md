# 加减号（QuantityControl）使用规则

> Figma node: `14475:13875`

## 什么时候用

购物车内已加购商品的数量调整，**唯一尺寸 69×22px**。购物车内的商品默认就展示加减号（而不是购物车按钮）。

## 什么时候不用

- 首次加购入口 → 用 `CartButton`
- 独立于购物车的数量输入（订单填写、份量选择）→ 用 `Stepper`
- 普通商品卡片（搜索/分类/首页推荐）一律不放加减号，加购走 `CartButton`；加减号几乎只出现在购物车内
- 小卡/泳道布局不展示加减号

## 变体选择

无布局变体，只有到达边界时的状态差异（跟随 ddds「无布局变体，只有状态差异」）：

| 场景 | 说明 |
|------|------|
| 正常调整 | 加减都可用（默认） |
| 已到最小值 | 减号禁用 |
| 已到最大值 | 加号变灰禁用 |

## 关键 Props

- **`value`/`defaultValue`/`onChange?({ value })`**：受控/非受控数量（裁决 3），对象参数、可选（CONVENTIONS.md §1/§3）。传 `value` 即为受控，组件不再维护内部状态；只传 `defaultValue`（或都不传）则由组件自己管理状态，初始值取 `defaultValue`，缺省时取 `min`。
- **`min`**：默认 `1`（ddds「购物车最少 1 件」）。
- **`max`**：默认 `999`（ddds「数量最多 +999」）。
- **`step`**：默认 `1`（ddds 没有长按连加，每次点击仅 ±1，见下方「决策」）。
- **`itemLabel`**：可选的条目上下文（CONVENTIONS.md §5），让减/加号无障碍名称带上下文，如 `itemLabel="有机鸡蛋"` → "减少有机鸡蛋数量"/"增加有机鸡蛋数量"；不传时是"减少"/"增加"。
- `onChange` 只在数量发生真实变化时触发：到达边界时都不会触发（钳制后与当前值相同直接返回），也永远不会带着越界的值触发（裁决 3）——本组件没有整体 `disabled` 概念（购物车里的加减号总是可操作的，只读展示不是它的场景，需要只读展示用 `Stepper` 的 `disabled`）。

## 交互行为

- **点击/键盘**：加减号都是 `Pressable`（原生 `<button>`），点击、聚焦后 Enter/Space 都能触发；到达边界时改用 `aria-disabled` 而不是原生 `disabled`（CONVENTIONS.md §4：原生 `disabled` 会在数量恰好到达边界时把聚焦其上的焦点甩到 `document.body`），按钮仍可聚焦，`commit()` 内部的钳制逻辑保证不会产生越界效果或多余的 `onChange` 调用（见下方「决策：键盘模型」）。
- **无长按连加**：ddds 明确「长按不能连加，每次点击仅 ±1」，这里不做任何长按重复触发（裁决 5，YAGNI）。
- **加购动画**：无（这是购物车列表内的调整控件，不含加入购物车的动效）。
- **宽度固定不撑开**：69×22 固定尺寸，数量到三位数（如 999）时数字紧贴两侧按钮但不会撑开容器宽度，与 ddds「位数多也不撑开」一致（见 `max-reached` 示例截图）。

## 决策：到达最小值时减号禁用，不是变删除

裁决 2 给了两个选项：减号变成删除（触发 `onDelete` 之类的独立回调）或禁用。ddds 的 `加减号.tsx` 里，减号按钮**没有任何禁用逻辑**——它总是同一个绿描边视觉，点击总是调用 `onDecrement`，最小值 1 完全由调用方在 `onDecrement` 里自行钳制（示例代码 `Math.max(1, q - 1)`）；购物车页面 `src/dev/pages/购物车.tsx` 的实际用法也是如此。ddds 的 rules.md 文字描述了「减到最小值时减号置灰；再次点击弹 Toast」，但这个视觉/交互在源码里从未真正实现——是文档与代码不一致（与 task-5-report.md 记录的 CartButton「黑夜模式」误分类是同一类问题）。

搜遍 ddds 全仓库（含 `src/dev/`），没有任何「减号变删除图标」「onDelete」的代码或注释痕迹，`删除`只出现在与本组件无关的 `Menu`/图标示例里。裁决 2 的落脚点「follow ddds」在两个选项之间只有一个有真实依据：**禁用**——它与 ddds 自己给加号做的「到达上限时禁用」是同一套机制（`加号可点击` prop → 原生 `disabled`），只是这里改成由 `min` 内部计算，不需要调用方再手动传一个布尔值。因此选择禁用，不引入 `onDelete`；ddds rules.md 提到的「弹 Toast」提示留给调用方（禁用的原生按钮不会再收到点击，调用方如果想在用户点在禁用按钮上时给提示，需要自己在按钮外层再包一层，不是本组件的职责）。

## 决策：键盘模型——按钮是唯一的可聚焦目标，数字只读

裁决 1 给了两种 WAI-ARIA 模式二选一：数字做成可编辑的 `role="spinbutton"`（配合上下方向键），或者数字只是展示文本、+/- 按钮本身是键盘焦点目标。ddds 的 `加减号.tsx` 把数量渲染成一个纯 `<span>{count}</span>`，不是 `<input>`，从未支持过输入/编辑；因此这里选第二种模式：数字是不可交互的纯文本（不聚焦、没有 `role`），加减号是两个 `Pressable`（原生 `<button>`），Enter/Space 原生可用，无障碍名称默认「减少」「增加」（传 `itemLabel` 后带上下文，CONVENTIONS.md §5）；数量变化时通过 `aria-live="polite"`（+`aria-atomic="true"`）让屏幕阅读器读出新值，不需要额外的 `aria-valuenow` 之类的 spinbutton 属性。已在浏览器测试里覆盖点击、Enter/Space、两侧边界 `aria-disabled` 不触发回调、边界上焦点不丢失。

## 决策：减号用 `circle-Minus` 图标自带的圆环代替单独描边

ddds 的减号是「白底 + 1px 绿描边 + 绿色横杠」，横杠本身是一段裸露的 SVG 路径（没有外框），外框靠 `Squircle`/`SQUIRCLE_22` 单独画出来。图标库当时没有一个「裸横杠、不带外框」的图标（`Minus` 图标自带一个圆角方框，`Pluses`——见下方——才是裸的十字）；fix round 1（P3-R10）之后新增了裸横杠的 `Minuses`（给 `Stepper` 用，见 `stepper/rules.md`「决策：减号用新增的 `Minuses`」），但那是无环的裸线条，本组件恰恰需要「环 + 杠」一体（环即描边），换成 `Minuses` 还是得再画一层描边，用不上它。与其再画一层 `Squircle` 描边、再叠加一个自带方框的 `Minus` 图标（两层外框会变成同心的方框套圆形，观感明显不对），这里改用 `circle-Minus`（圆形外框 + 横杠一体的图标）直接当减号用：外层只留一个 `bg-card` 白色 Squircle 打底，`circle-Minus` 图标本身的圆环充当「绿色描边」，图标整体着色为 `icon-brand`（禁用时 `icon-tertiary`，见下一条）。

- **尺寸近似**：ddds 按钮直径 22px，`Icon` 只有 12/16/24/32 四档，最近的是 24（差 2px，比 16 的差值 6px 更接近，方向是「更大」）。24px 的图标画布比 22px 的按钮略大，`circle-Minus` 自身的圆环在 24px 画布里有 2px 内缩（半径 20/24），换算到 22px 按钮上，圆环会比 ddds 原图更靠里一点点（约 1px 的可见留白），肉眼几乎看不出来（见截图）。
- 这是一个视觉技巧上的偏离，不是尺寸数值的偏离：物理直径仍然是 ddds 的 22px（`quantity-control.button-size`），偏离只在于「用图标自带的圆环模拟描边」这一种画法，与 `cart-button` 用「两层同心 Squircle 模拟描边」是同一类问题的不同解法（这里因为需要同时画出横杠，没有再叠一层裁切）。

## 决策：加号图标用 `Pluses`（裸十字），不是 `Plus`

ddds 加号是「实心绿色圆 + 白色裸十字」，没有外框。图标库里 `Plus`/`circle-Plus` 都自带外框（方框/圆环），叠在已经是实心圆的加号背景上会多出一圈不存在的描边；`Pluses`（图标目录名如此，命名由来未核实，推测是 Figma 图层原名直接映射）是纯十字路径，没有外框，与 ddds 的 `M5 1V9M1 5H9` 路径构造方式一致。尺寸上 ddds 十字画布是 10×10，最近的可用尺寸是 12（比 16 更近），因此 `size={12}`，比 ddds 略大一圈，可接受。

到达 `max` 时加号背景从 `bg-brand`（绿）变成灰色实心填充（`quantity-control.disabled-fill`，同 `cart-button.disabled-fill` 的取值 `#CCCCCC`，两个组件各自登记，见 tokens），**图标始终是白色**（`icon-inverse`），与 ddds「Plus icon — always WHITE regardless of disabled state」完全一致，不随 disabled 变化。

## 无障碍名称

| 按钮 | aria-label（默认，`itemLabel` 未传） | aria-label（`itemLabel="有机鸡蛋"`） |
|------|-----------|-----------|
| 减号 | 「减少」 | 「减少有机鸡蛋数量」 |
| 加号 | 「增加」 | 「增加有机鸡蛋数量」 |

`itemLabel` 是唯一的覆盖入口（CONVENTIONS.md §5：让默认值带上下文，不是另开一个全量覆盖的 `aria-label` prop——两个按钮各自需要不同的文案，单个 `aria-label` 覆盖不了两处）。数量展示区 `aria-live="polite"` + `aria-atomic="true"`，点击后屏幕阅读器会读出变化后的完整数值。

## 决策：触控热区（Track B：CONVENTIONS.md §8）

减/加号固定 `quantity-control.button-size`（22px），小于 `size.touch.min`（44px）——
final-review.md I5 点名，本轮补齐。整个控件固定总宽 69px，减/加号与中间数字展示区之间**没有**
间距（`inline-flex items-center`，无 `gap`）——与 `Stepper` 的 `small` 类型同一种"贴边分段"结构，
不能用四周对称扩展（`hit-area-min`）：那样会让减/加号各自的热区都往数字区方向扩，理论上仍有安全
余量（数字区固定 69-22-22=25px 宽，两侧各扩 11px 合计 22px < 25px），但这个安全余量完全依赖三个
固定尺寸恰好没有变化——三个尺寸目前都是 `provisional: true`（登记于
`packages/tokens/src/component/quantity-control.json`，等待正式 Figma 复核），一旦其中任何一个
调整就可能变成真的重叠。改用与 `Stepper`（`small`）完全相同的一对工具类：减号（左）用
`hit-area-min-s`（钉死右缘只往左扩），加号（右）用 `hit-area-min-e`（钉死左缘只往右扩）——两者
永远不会在数字区上方相遇，不依赖任何当前的具体像素数字，token 数值以后怎么调整都不会破坏"不重叠"
这条不变量。

## 示例

```tsx
import { QuantityControl } from '@ddmc-ds/ui'

// 非受控（组件自己管理状态）
<QuantityControl defaultValue={qty} itemLabel={product.name} onChange={({ value }) => syncToCart(value)} />

// 受控（外部状态，如按库存动态调整 max）
<QuantityControl value={qty} max={product.stock} onChange={({ value }) => setQty(value)} />
```

## 常见误用

- 在购物车之外的独立场景使用（如订单份量选择）→ 应用 `Stepper`
- 把 `QuantityControl` 和 `Stepper` 交替使用造成视觉不一致
- 受控模式下不响应 `onChange` 更新 `value`（会导致点击后数字看起来「没反应」——这是受控组件的正常行为，不是 bug，见浏览器测试里的「受控模式」用例）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 独立于购物车的数量输入 | `Stepper` |
| 首次加购入口 | `CartButton` |
