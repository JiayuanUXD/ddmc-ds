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
| 页面底部固定操作栏（结算、确认支付、提交订单） | `xlarge`（42px），必须搭配 `fullWidth` |
| 弹窗内主操作、卡片内操作 | `large`（30px，默认） |
| 列表行内操作、标签旁次要动作 | `medium`（24px） |
| 紧凑布局、标签式操作 | `small`（20px） |

**`variant`（类型）：**

| 场景 | variant |
|------|---------|
| 每个页面/弹窗的唯一主操作 | `primary`（绿色渐变，默认） |
| 与 primary 并列的取消/返回 | `secondary`（白底绿描边） |

**纯图标按钮（不传 `children`）：** 只传 `iconLeft` 或 `iconRight`、不传文案即为纯图标按钮，呈近正方形。当前实现没有为纯图标场景单独定宽，宽度仍由内容撑开。

## 关键 Props

- `fullWidth`（默认 `false`）：`false` = 内容宽度；`true` = 撑满父容器，底部操作栏必须设为 `true`
- `disabled`：条件未满足时（购物车为空、表单未填完）使用；置灰且不触发 `onPress`
- `iconLeft` / `iconRight`：**必须传 `<Icon>` 元素**（禁止内联 svg / 第三方图标库）；渲染时组件会按 `size` 自动改写图标的 `size`（xlarge/large→16，medium/small→12），调用方不需要自己计算
- `variant` 仅 `primary` / `secondary`，**无 danger 型**；破坏性操作放 `弹窗` 的 `action kind=danger`（尚未迁移）
- **暂无 `loading` prop**："提交中" 由调用方 `disabled` + 改文案实现
- 形状：各尺寸均为胶囊形；文字建议 ≤6 字、不换行
- **一行最多 2 个按钮**（不考虑 3 个）；底部双按钮等分宽度、间距 12px，主操作（`primary`）放右侧

## 决策：按压态视觉本阶段未迁移

ddds 参考实现里，`Primary` 按下时渐变加深、`Secondary` 按下时浅绿底，对应 Figma `状态=Clicked`。这两个按下态的取值在现有设计变量里都没有对应（分别需要一个更深的渐变、一个 9% 透明度的绿色浅底），且任务的测试要求（点击触发 `onPress`、禁用不触发、截图基准）都不依赖按下态视觉。本阶段先不迁移，避免为一个未测试的视觉细节新增多个组件值；如后续页面明确需要，再补充 `button.gradient-pressed` 等组件值。

## 示例

```tsx
import { Button, Icon } from '@ddmc-ds/ui'

// 底部结算栏
<Button size="xlarge" fullWidth onPress={handleCheckout}>去结算</Button>

// 弹窗双按钮
<Button variant="secondary">取消</Button>
<Button variant="primary">确认</Button>

// 禁用状态
<Button size="xlarge" fullWidth disabled>去结算</Button>

// 带图标
<Button size="medium" iconLeft={<Icon name="Cart" />}>购物车</Button>
```

## 常见误用

- 商品卡片右下角加购用 `<Button>`，应用尺寸和交互模式匹配的加购组件（尚未迁移）
- 一个页面/弹窗出现多个 `variant="primary"`：primary 应全局唯一，其余用 `secondary`
- 卡片/列表行内用 `xlarge`：`xlarge` 仅用于底部固定操作栏
- 用 HTML 原生 `<button>` 替代整个组件，丢失视觉规范与图标自动定尺寸

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 商品卡片右下角加购 | `购物车按钮`（尚未迁移） |
| 购物车内数量调整 | `加减号`（尚未迁移） |
| 独立场景数量输入 | `步进器`（尚未迁移） |
