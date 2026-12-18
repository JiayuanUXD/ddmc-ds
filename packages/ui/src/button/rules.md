# 按钮（Button）使用规则

## 什么时候用

页面或弹窗中需要用户触发主流程操作时使用。

## 什么时候不用

- 商品卡片右下角首次加购 → 用 `购物车按钮`（尚未迁移）
- 购物车内数量调整 → 用 `加减号`（尚未迁移）
- 独立场景数量输入 → 用 `步进器`（尚未迁移）
- 禁止用 HTML 原生 `<button>` 替代（组件内部用原生 `<button>` 实现不算违反，那是实现细节）

## 变体选择

**`size`（尺寸）：**

| 场景 | size |
|------|------|
| 半屏面板、弹层底部的确认/提交（保存、选好了、新增地址、加入购物车） | `xxlarge`（44px），搭配 `solid`；整行时加 `fullWidth` |
| 页面底部固定操作栏（结算、确认支付、提交订单） | `xlarge`（42px），必须搭配 `fullWidth` |

底栏主按钮（设计负责人 2026-12-04 确认）：**新建的底栏一律用 `Button`**；红色的「立即支付」是 `xlarge` + `gradient="gradient.promo-red"`（`CheckoutPayBar` 已是这样）。已有的 `CartSettleBar`「去结算」（宽 105、左右内边距 14、字 `type-standard-16`）和 `PromoGatherFooter` 的按钮（高 44、左右 24、品牌渐变）与 `Button` 现有尺寸都对不上，**保持手写现状，不为统一而改**。
| 弹窗内主操作、卡片内操作 | `large`（30px，默认） |
| 列表行内操作、标签旁次要动作 | `medium`（24px） |
| 紧凑布局、标签式操作 | `small`（20px） |

**`variant`（类型）：**

| 场景 | variant |
|------|---------|
| 每个页面/弹窗的唯一主操作 | `primary`（绿色渐变，默认） |
| 半屏面板、弹层底部的确认（品牌纯色、不带渐变；设计负责人 2026-12-03 确认以这些楼层的现状为标准） | `solid`（品牌纯色，通常配 `xxlarge`） |
| 与 primary 并列的取消/返回 | `secondary`（白底绿描边） |
| 不强调品牌色的次要操作 | `neutral`（灰色描边、主要文字色） |

**纯图标按钮（不传 `children`）：** 只传 `iconLeft` 或 `iconRight`、不传文案即为纯图标按钮，呈近正方形。当前实现没有为纯图标场景单独定宽，宽度仍由内容撑开。**没有文案子节点时必须传 `aria-label`**（如 `<Button iconLeft={<Icon name="Share" />} aria-label="分享" onPress={...} />`），否则屏幕阅读器读不出这个按钮是做什么的；有文案子节点时按钮的无障碍名称自动取自内部文字，可以不传。

## 关键 Props

- `fullWidth`（默认 `false`）：`false` = 内容宽度；`true` = 撑满父容器，底部操作栏必须设为 `true`
- `disabled`：条件未满足时（购物车为空、表单未填完）使用；置灰且不触发 `onPress`
- `iconLeft` / `iconRight`：**必须传 `<Icon>` 元素**（禁止内联 svg / 第三方图标库）；渲染时组件会按 `size` 自动改写图标的 `size`（xxlarge/xlarge/large→16，medium/small→12），调用方不需要自己计算
- `aria-label`：**没有文案子节点（纯图标按钮）时必须传**，供屏幕阅读器朗读；有文案子节点时按钮的无障碍名称自动取自内部文字，可以不传
- `variant` 支持 `primary` / `solid` / `secondary` / `neutral`，**无 danger 型**；`gradient` 只对 `primary` 生效，`solid` 永远是品牌纯色；破坏性操作放 `弹窗` 的 `action kind=danger`（尚未迁移）
- **暂无 `loading` prop**："提交中" 由调用方 `disabled` + 改文案实现
- 形状：各尺寸均为胶囊形；文字建议 ≤6 字、不换行
- **一行最多 2 个按钮**（不考虑 3 个）；底部双按钮等分宽度、间距 12px，主操作（`primary`）放右侧

## 规则：没有 `onPress` 且非 `disabled` 时不是一个"看起来能点、其实是空操作"的按钮（P1-R11(a)）

`onPress` 是可选 prop：不传且 `disabled` 也不是 `true` 时，`Button` 不会渲染一个 `onClick={undefined}`
的原生 `<button>`——那样的按钮鼠标点没反应，但键盘 Tab 还能聚焦到它、Enter/Space 按下去也没反应，
对键盘/屏幕阅读器用户来说是一个"存在但失灵"的控件，比根本不存在更让人困惑（同一条规则见
`packages/ui/src/pressable/rules.md` 的 `OptionalPressable`）。这种情况下 `Button` 改为渲染一个
`className`/内联样式完全相同、但没有 `<button>` 标签、没有 `role="button"`、不进 Tab 顺序的普通
`<span>`——**视觉不受影响**（截图基准不需要为此更新），内容（图标、文案）照常渲染，只是不可交互。

**`disabled` 不受这条规则影响**：`disabled` 表达的是"这个操作现在不可用"（比如购物车为空、库存不足），
不是"这个操作从不存在"，即使这次调用没有传 `onPress`，`disabled` 时也始终渲染原生 `disabled` 的
`<button>`（等条件满足、调用方后续传入 `onPress` 且去掉 `disabled` 时，用户能在同一个位置继续操作）。

`aria-label` 不会转发到不可交互的 `<span>` 分支：`<span>` 没有控件语义，无障碍名称没有意义。

**实际影响**：本设计系统里所有把 `<Button>` 当"可选交互目标"使用的调用方（比如 `onPress` 来自一个
可能为 `undefined` 的业务回调）自动获得这条保护，不需要调用方自己判断"要不要渲染这个按钮"——正常
传 `onPress` 即可，`Button` 自己处理"回调缺席"的情况。

## 决策：按压态视觉本阶段未迁移

设计稿里，`Primary` 按下时渐变加深、`Secondary` 按下时浅绿底，对应 Figma `状态=Clicked`。这两个按下态的取值在现有设计变量里都没有对应（分别需要一个更深的渐变、一个 9% 透明度的绿色浅底），且任务的测试要求（点击触发 `onPress`、禁用不触发、截图基准）都不依赖按下态视觉。本阶段先不迁移，避免为一个未测试的视觉细节新增多个组件值；如后续页面明确需要，再补充 `button.gradient-pressed` 等组件值。

## 决策：secondary 的 0.5px 描边用内侧阴影画（接手整修 A，改了视觉）

`secondary` 的绿描边（`color.brand.default`，`size.0-5`）用 `box-shadow: inset 0 0 0 0.5px` 画，不用 CSS `border`。原因：Chromium 在 1 倍屏上把 0.5px 的 border 取整成 1px，而 `hit-area-min` 的 `::before` 是绝对定位、容纳块是按钮的 padding box——按钮宽于 44 时，上下探出去的热区左右各缺 1px（`packages/ui/test/browser/outline-hit-area.test.tsx` 按按钮外沿量 5 个探针，改前四档尺寸全部落空，改后全部命中；订单楼层的描边按钮 `order-button.tsx` 在接手 T11 查到同一根因，做法相同）。

视觉变化：描边不再占盒子，1 倍屏上描边由取整后的 1px 变回 0.5px（更细），按钮宽度少 2px（左右两条 border）；2 倍屏上描边位置与粗细不变，宽度少 1px。截图基准 `button-secondary-large`、`button-secondary-medium` 与楼层 `promo-activities-default` 随之更新（逐张检查见 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/baselines.md`）。primary 不受影响。

## 示例

```tsx
import { Button, Icon } from '@ddmc-ds/ui'

// 底部结算栏
<Button size="xlarge" fullWidth onPress={handleCheckout}>去结算</Button>

// 弹窗双按钮
<Button variant="secondary" onPress={handleCancel}>取消</Button>
<Button variant="primary" onPress={handleConfirm}>确认</Button>

// 半屏面板、弹层底部的确认（品牌纯色、44 高、整行）
<Button variant="solid" size="xxlarge" fullWidth onPress={handleConfirm}>确认</Button>

// 禁用状态（onPress 照常传，等 outOfStock 变 false 后同一个按钮直接可点）
<Button size="xlarge" fullWidth disabled={outOfStock} onPress={handleCheckout}>去结算</Button>

// 带图标
<Button size="medium" iconLeft={<Icon name="Cart" />} onPress={handleViewCart}>购物车</Button>
```

## 常见误用

- 商品卡片右下角加购用 `<Button>`，应用尺寸和交互模式匹配的加购组件（尚未迁移）
- 一个页面/弹窗出现多个 `variant="primary"`：primary 应全局唯一，其余用 `secondary`
- 卡片/列表行内用 `xlarge`：`xlarge` 仅用于底部固定操作栏
- 用 HTML 原生 `<button>` 替代整个组件，丢失视觉规范与图标自动定尺寸
- 误以为不传 `onPress` 也能渲染出一个可点击按钮：`onPress` 缺席且非 `disabled` 时会变成不可交互的 `<span>`（见上方 P1-R11(a) 规则），这是有意为之，不是 bug——需要交互就必须传 `onPress`

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 商品卡片右下角加购 | `购物车按钮`（尚未迁移） |
| 购物车内数量调整 | `加减号`（尚未迁移） |
| 独立场景数量输入 | `步进器`（尚未迁移） |

## 组件状态：draft

视觉尚未与设计稿逐项核对：本组件源自阶段 1，阶段 1 没有产出属性级对照表（见
`docs/superpowers/reports/2026-09-25-phase1-acceptance.md`），按 task-14-rulings.md 裁决 5
「absence of evidence means draft」保持 draft。交互测试也有缺口：
`test/browser/components.test.tsx` 的「Button 交互」只测了点击（含 disabled 不触发），没有单独的
Enter/Space 键盘测试——`Button` 内部直接渲染原生 `<button>`（与 `Pressable` 结构相同但各自独立
实现），「Pressable 交互」证明了同结构在本测试环境下 Enter/Space 确实生效，但这是旁证，不是
`Button` 自己的直接测试。**升级为 stable 需要**：(1) 补一份 `Button` 与设计稿「按钮」（Figma An7YbG0EWIpL2ha3r1Wd0B 8284:16216）的属性级
对照表（四档尺寸的高度/内边距/字号、primary/secondary 两种类型的颜色与描边）；(2) 给
`Button` 补一条独立的 Enter/Space 键盘测试。

## 已登记、尚未使用的设计变量

下面这条组件值登记在 `packages/tokens/src/component/button.json`，本组件目前没有「危险/强促销」渐变底的变体，实现里没有用到，所以本页「设计变量」一节（只列实现真正用到的）里没有它。保留是因为最新代理普查（`governance/census/2026-09-26-proxy-5/`）里这道渐变只靠它精确命中——删掉以后覆盖率数字不变，但这个取值会改靠以「出处证据不足」为由登记的例外 `exception.insufficient-attribution-evidence` 覆盖，主会话 2026-10-09 裁定不这样做，保留精确归属。以后要加这个变体时直接引用。2026-10-09 舍弃文档站「设计变量 · 组件值」页时整理（原来只有那个页面列得出它）。

| 设计变量 | 取值 | 出处 | 为什么保留 |
|---|---|---|---|
| `button.danger-gradient-bg` | `#FF3133 0% → #EC1212 100%` | 设计上下文「Button/_Button Medium」参考实例的红色渐变底，角度 90°（节点 23635:8897 / 23635:8909）；两个色标即 `color.red.500`、`color.red.700` | 普查里这道渐变（1 次）只靠它精确命中；删了会落回例外 |

## 灰色描边变体（2026-10-15）

用户指定新增 `neutral` 变体，原绿色 `secondary` 保留。描边使用 `button.neutral-border`（引用语义色 `color.border.button`「描边·按钮」）：浅色 #CCCCCC，深色引用 `color.neutral.675`（#515151，设计负责人 2026-10-16 决定，依据为按规则推出）；文字使用 `color.text.primary`。四档尺寸、图标、禁用和交互规则与其他按钮一致，0.5px 描边同样以内侧阴影绘制。

## 搜索组合扩展

主要按钮允许 gradient 引用已登记的渐变变量（与 Tag 同一类型），仅 primary 生效；不传时沿用品牌渐变，尺寸、焦点环、可选点击与热区仍复用 Button。

## 搜索榜单按钮精确尺寸（2026-11-23）

ranking为搜索榜单专用组合。根据已核对390px标准稿，宽62px、高21px，文字复用text.header.11（11/14px Medium），左右内边距均为5px，文字在固定62×21px按钮中水平、垂直居中（2026-11-23用户批注修订）；复用radius.6。尺寸由既有size.20+size.1、size.44+space.18表达，不新增尺寸变量。内高光使用button.ranking-inset-shadow组件值并加inset；其它尺寸与默认按钮保持原有实现。


## 优惠券操作尺寸

`coupon` 用于整券内操作：12/14px Medium 文字、上下6px、左右9px，高26px。`coupon-large` 用于大字券：14/16px Medium 文字，相同内边距，高28px。两者沿用 Button 的胶囊圆角、可选回调、图标及最小44px热区；调用方负责与范围行保持热区间隔。渐变与文字颜色通过已有 `gradient`、`textColor` 参数引用登记过的变量，不改变 Button 默认样式。

## 行内小字操作

inline-small用于说明行内的紧凑操作：24px高、左右6px、上下5px，文字复用type-standard-11（11/14px Regular）。来源Figma usBvCSYldbv2uJ3lINQbgm 5721:119135 的「使用最大优惠」。沿用胶囊、热区、回调与已有渐变变量，不改变其他尺寸。
