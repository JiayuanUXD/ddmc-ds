# 弹窗（Dialog）使用规则

> ddds 参考：`~/App/ddds/src/components/弹窗/`（Figma node `3873:17915`）。自研组件，不封装
> antd-mobile（见下方「决策：自研而不是封装 antd-mobile」）。

## 什么时候用

需要打断用户当前流程的信息反馈、操作确认或内容输入时使用。

## 什么时候不用

- 轻量非打断提示 → 用 `Toast`
- 需要在页面内展示一组内容/操作，但不需要打断到必须先做选择才能继续 → 用 `Sheet`
- 标题栏右上角弹出的操作列表 → 用 `Menu`

## 三种结构（ddds 弹窗/rules.md）

| 结构 | 使用场景 | 关键 props |
|------|---------|-----------|
| 反馈类（无标题） | 纯文字告知，单个"知道了" | 只传 `description` |
| 确认类 | 需要用户确认或选择 | `title` + `description`（可选）+ 2+ 个 `actions` |
| 输入类 | 收集用户单行文字 | `title` + `children`（自定义内容插槽） |

**actions 布局：**

| 数量 | stackActions | 渲染方式 |
|------|-------------|---------|
| 1 个 | — | 全宽居中 |
| 2 个 | `false`（默认） | 左右平分+竖向分割线 |
| 2 个 | `true` | 垂直堆叠（文字过长时） |
| 3+ 个 | — | 垂直堆叠 |

**action tone：**

| tone | 颜色 | 使用场景 |
|------|------|---------|
| `primary`（默认） | 绿色 | 主确认操作 |
| `secondary` | 黑色 | 取消、关闭 |
| `danger` | 红色 | 删除、清空等破坏性操作 |

## Props

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `visible` | `boolean` | 必填 | 是否显示 |
| `title` | `string` | — | 标题；不传是反馈类结构 |
| `description` | `string` | — | 正文 |
| `actions` | `DialogAction[]` | `[]` | 操作按钮，见上方布局表 |
| `stackActions` | `boolean` | `false` | 强制 2 个按钮垂直堆叠 |
| `scrollable` | `boolean` | `false` | 正文可滚动（超出 `dialog.description-max-height` 内部滚动） |
| `onClose` | `() => void` | 必填 | 见下「决策：遮罩点击行为」 |
| `onAction` | `(payload: { key }) => void` | — | 点击/键盘激活某个 action 时触发 |
| `children` | `ReactNode` | — | 输入类结构的自定义内容插槽 |

`DialogAction`：`{ key: string; text: string; tone?: 'primary' \| 'secondary' \| 'danger' }`。

## 决策：自研而不是封装 antd-mobile（总体架构方案 §5.3 退出条件）

task-10-brief.md 原定 `base: 'antd-mobile/Dialog'`。实际验证 antd-mobile 5.43.0 的 `Dialog`
（内部是 `CenterPopup` + `Mask`）后发现它完全没有满足 a11y/焦点要求的扩展点：

- `dialog.d.ts` 的 `NativeProps` 只开放 4 个 CSS 变量（`--background-color`/`--border-radius`/
  `--max-width`/`--min-width`/`--z-index`），没有 `aria-modal`、没有任何 `data-*`/`aria-*`
  透传入口；`Dialog` 组件自己的实现（`dialog.js`）手动列出转发给 `CenterPopup` 的属性白名单，
  没有 `...rest` 展开，连每个组件都要有的 `data-ddmc-component` 观测标记都挂不上去。
- `CenterPopup`/`Mask` 全文（`center-popup.js`/`mask.js`）没有任何 `keydown` 监听、没有任何
  `focus()` 调用——Escape 关闭、打开时焦点移入、Tab 焦点陷阱、关闭后焦点归还，antd 一个都没做。
- `DialogActionButton`（`dialog-action-button.js` 第 18 行）硬编码
  `color: action.danger ? 'danger' : 'primary'`：非 danger 的按钮永远是绿色 primary，没有 ddds
  `secondary`（黑色）tone 的公开入口。

要在这些缺口上补齐 a11y/焦点要求，唯一办法是绕开 antd 的封装边界、直接用 `querySelector` 操作它
内部未公开、版本升级可能改变的 DOM 结构（`.adm-dialog`/`.adm-center-popup-wrap` 等）——这正是总体
架构方案 §5.3 描述的"需要大面积覆盖内部结构"退出条件。因此改为自研，对外接口保持声明式
`visible`+`onClose`+挂载到设备容器，与 Sheet/Toast 一致；`base` 字段留空。详细证据见
task-10-report.md。

## 决策：遮罩点击行为

没有自定义内容（`children`，即反馈类/确认类结构）时点击遮罩触发 `onClose`——ddds 弹窗/rules.md
的反馈类、确认类示例都传了 `onMaskClick`。有自定义内容（`children`，即输入类结构）时点击遮罩
**不**触发 `onClose`，避免用户已经输入的内容被一次误触清空——ddds 弹窗/rules.md 的三个示例里，
唯一没有传 `onMaskClick` 的恰好就是输入类示例（修改备注）。

这个判断依据"是否有 `children`"而不是"是否是确认类"：ddds 自己的确认类示例（删除确认）也传了
`onMaskClick`，会在点遮罩时关闭。如果之后需要"确认类也不许点遮罩关闭"的更严格规则，需要重新评估
（见 task-10-report.md 的 concerns）。

## 决策：焦点管理

打开时：记录当前聚焦的元素（关闭后恢复），并把焦点移入弹窗——`actions` 不为空时聚焦**最后一个**
action 按钮（布局上通常是主操作/确认操作的位置），否则聚焦弹窗容器本身（`role="dialog"` 元素，
`tabIndex={-1}`）。

打开期间：Tab/Shift+Tab 只在弹窗内的可聚焦元素之间循环（焦点陷阱），越过首尾时回绕，不会跑到弹窗
外的页面内容上。

关闭时（`visible` 变为 `false`，或组件卸载）：焦点回到打开前记录的元素。

全部基于原生 DOM API（`document.activeElement`/`.focus()`/`keydown` 监听）实现，不引入第三方
focus-trap 库——antd 没有提供任何可复用的部分（见上方自研决策）。

## 决策：字重通过两个完整的 typography 组件值表达，不是"基准值+覆盖"

`primary`/`danger` 两个 tone 的按钮字重（600，对应 ddds 弹窗.tsx 第 19/21 行）和 `secondary` 的
字重（400，第 20 行）size/行高完全相同，只有字重不同。设计变量的 `font` 简写在构建期已经把字重
/字号/行高/字族合并成一个不可拆分的字符串（`vars.dialog.buttonText` 只暴露一个 CSS 变量），组件
运行时没办法"引用基准值、只覆盖字重"，因此登记为两个完整的组件值：`dialog.button-text`
（常规基准，secondary 用）与 `dialog.button-text-strong`（半粗，primary/danger 用）。

## 决策：卡片内文字区/输入框宽度不重复登记

ddds 弹窗.tsx 里"文字区"和"输入框"两处都写死 `width: 272`（第 171/211 行）。272 = 卡片宽度
320（`dialog.width`）− 左右内边距 24×2（`space.24`），是一个可以从其它已登记数值推导出来的宽度，
不是独立的设计决策。本组件用布局表达（内容区 `width: 100%`），不重复登记这个可推导值。

## Task 13 交接：输入类结构改用 Input 组件

ui 的 `Input` 组件在 Task 13 才落地。目前输入类结构的示例（`dialog.demos.tsx` 的 `input` 示例）
用原生 `<input>` 组成，只用设计变量样式（`bg-page`/`rounded-6`/`type-paragraph-16`/
`text-secondary`，均为已存在的语义/组件值，没有为此新增任何 token），标签用可见文案（`sr-only`）。
`Dialog` 本身不关心 `children` 里具体是什么，只按"有没有 children"决定内容区间距（8/16）与遮罩
是否可点击关闭；Task 13 落地 `Input` 后，`dialog.demos.tsx` 的 `input` 示例应该把这个原生 `<input>`
换成 `<Input>`，`Dialog.tsx` 本身预期不需要改动。

## 示例

```tsx
import { Dialog, DeviceProvider } from '@ddmc-ds/ui'

// 反馈类
<DeviceProvider>
  <Dialog
    visible={open}
    description="订单已提交，预计30分钟内送达"
    actions={[{ key: 'ok', text: '知道了' }]}
    onAction={() => setOpen(false)}
    onClose={() => setOpen(false)}
  />
</DeviceProvider>

// 确认类
<Dialog
  visible={open}
  title="确认删除"
  description="删除后无法恢复"
  actions={[
    { key: 'cancel', text: '取消', tone: 'secondary' },
    { key: 'confirm', text: '确认删除', tone: 'danger' },
  ]}
  onAction={({ key }) => { if (key === 'confirm') handleDelete(); setOpen(false) }}
  onClose={() => setOpen(false)}
/>

// 输入类（Task 13 前，原生 input）
<Dialog
  visible={open}
  title="修改备注"
  actions={[
    { key: 'cancel', text: '取消', tone: 'secondary' },
    { key: 'save', text: '保存' },
  ]}
  onAction={({ key }) => { if (key === 'save') handleSave(note); setOpen(false) }}
  onClose={() => setOpen(false)}
>
  <input value={note} onChange={e => setNote(e.target.value)} placeholder="请输入门牌号" aria-label="门牌号" />
</Dialog>
```

## 常见误用

- 用弹窗显示"已加入购物车""复制成功"等轻量反馈（应用 `Toast`）
- 超过 3 个 action 不设 `stackActions=true`，导致按钮文字溢出（3 个以上本身已经强制垂直堆叠，
  这条只影响恰好 2 个 action 的场景）
- 在 `DeviceProvider` 之外单独渲染 `Dialog`（浮层会退回挂到 `document.body`，预览裁切场景下位置
  不对，同 Sheet）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 轻量自动消失反馈 | `Toast` |
| 不需要打断到必须先做选择才能继续的半屏内容 | `Sheet` |
| 标题栏右上角弹出的操作列表 | `Menu` |
