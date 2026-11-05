# 弹窗（Dialog）使用规则

> 设计参考：Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915。自研组件，不封装
> antd-mobile（见下方「决策：自研而不是封装 antd-mobile」）。

## 什么时候用

需要打断用户当前流程的信息反馈、操作确认或内容输入时使用。

## 什么时候不用

- 轻量非打断提示 → 用 `Toast`
- 需要在页面内展示一组内容/操作，但不需要打断到必须先做选择才能继续 → 用 `Sheet`
- 标题栏右上角弹出的操作列表 → 用 `Menu`

## 三种结构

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
| `onSelect` | `(payload: { key }) => void` | — | 点击/键盘激活某个 action 时触发 |
| `children` | `ReactNode` | — | 输入类结构的自定义内容插槽 |

`DialogAction`：`{ key: string; text: string; tone?: 'primary' \| 'secondary' \| 'danger' }`。

## 决策：自研而不是封装 antd-mobile（总体架构方案 §5.3 退出条件）

task-10-brief.md 原定 `base: 'antd-mobile/Dialog'`。实际验证 antd-mobile 5.43.0 的 `Dialog`
（内部是 `CenterPopup` + `Mask`）后发现它完全没有满足 a11y/焦点要求的扩展点：

- `dialog.d.ts` 的 `NativeProps` 只开放 4 个 CSS 变量（`--background-color`/`--border-radius`/
  `--max-width`/`--min-width`/`--z-index`），没有 `aria-modal`、没有 `aria-labelledby`/
  `aria-describedby` 的透传入口。
- `CenterPopup`/`Mask` 全文（`center-popup.js`/`mask.js`）没有任何 `keydown` 监听、没有任何
  `focus()` 调用——Escape 关闭、打开时焦点移入、Tab 焦点陷阱、关闭后焦点归还，antd 一个都没做。
- `DialogActionButton`（`dialog-action-button.js` 第 18 行）硬编码
  `color: action.danger ? 'danger' : 'primary'`：非 danger 的按钮永远是绿色 primary，没有设计稿
  `secondary`（黑色）tone 的公开入口。

要在这些缺口上补齐 a11y/焦点要求，唯一办法是绕开 antd 的封装边界、直接用 `querySelector` 操作它
内部未公开、版本升级可能改变的 DOM 结构（`.adm-dialog`/`.adm-center-popup-wrap` 等）——这正是总体
架构方案 §5.3 描述的"需要大面积覆盖内部结构"退出条件。因此改为自研，对外接口保持声明式
`visible`+`onClose`+挂载到设备容器，与 Sheet/Toast 一致；`base` 字段留空。详细证据见
task-10-report.md。

**fix round 1（P3-R18）更正：`data-ddmc-component` 观测标记不是自研的理由之一。** 原稿这里还有一条
证据——"`Dialog` 自己的 props 是一份固定的 allowlist（没有 `...rest` 展开），连每个组件都要有的
`data-ddmc-component` 观测标记都没有转发路径"。复审指出这条不成立：`withNativeProps`
（`utils/native-props.js` 第 14-19 行）本身会把调用方传入的任意 `data-*`/`aria-*` 属性转发到根
节点，`CenterPopup` 自己就是用 `withNativeProps(mergedProps, ...)`（`center-popup.js` 第 58 行）
包出来的——直接用 `CenterPopup`（而不是经过 `Dialog` 这一层）传 `data-ddmc-component`，是能转发到
DOM 上的。转发不到的真正原因是 `dialog.js`（第 48-69 行）自己在
`React.createElement(CenterPopup, {...})` 时手工列了一份固定属性表、没有 `...props` 展开，把这个
属性挡在了 `withNativeProps` 之前——这是 `Dialog` 这一层包装选择的结果，不是 antd 底层架构做不到；
就算真的挡住了，这个仓库也已经有处理"标记挂不上真实弹出节点"这种情况的先例
（`Toast.tsx` 第 27-30 行的占位 `<span>` 标记），不足以单独构成自研的理由。这条证据已经从上面的列表
里删掉，自研的决策本身不受影响——真正撑住这个决策的是 a11y/焦点/tone 那三条缺口（上面保留的三条），
它们在 `CenterPopup`/`Mask` 这一层同样成立，见下一段。详细证据见 task-10-report.md 的更正说明。

**复审同时指出：上面的论证只针对 antd 高层的 `Dialog` 组件本身，没有单独评估更薄的一层——直接用
antd 导出的 `CenterPopup` + `Mask` 两个原语自己拼装、自己补 a11y。** 这条路径也评估过，结论仍然是
不接入：

- a11y/焦点缺口在这一层依然成立：上面第二条证据本来就是直接读 `center-popup.js`/`mask.js`
  （不是 `dialog.js`）得出的——`keydown`/`focus()` 两个关键字在这两个文件里都是零匹配。换成直接用
  `CenterPopup`/`Mask` 并不会多出任何现成的 a11y/焦点能力，仍然要从零开始补齐，工作量没有减少。
- `CenterPopup` 会引入一个不需要的入场/退场动效：`center-popup.js` 第 1、25-33 行用
  `@react-spring/web` 的 `useSpring` 给 `scale`（0.8→1）/`opacity`（0→1）做弹簧过渡
  （`{mass:1.2, tension:200, friction:25, clamp:true}`）。本组件不做入场/退场动画——
  打开即是最终状态，没有渐显/缩放过程；自研实现（`Dialog.tsx`）没有任何 CSS 过渡。走
  `CenterPopup` 反而要么接受一个不需要的动效，要么再想办法关掉 antd 内置的这个
  `useSpring`，两种都算不上"更薄"的路径。
- 滚动锁定：本组件用简单的 `document.body.style.overflow = 'hidden'`（`Dialog.tsx` 第 149-157 行的 effect）；
  `CenterPopup` 内部走的是 antd 自己的 `useLockScroll`
  （`center-popup.js` 第 52 行），是一个监听 `touchmove`、专门处理 iOS 12 滚动穿透的实现
  （`utils/use-lock-scroll.js` 注释原话"we have to compatible with iOS 12"），比这种简单的
  body overflow 锁定复杂得多——走 `CenterPopup` 又会引入一段行为更复杂的滚动
  锁定逻辑，还是需要额外决定要不要保留。

综合以上，§5.3 的退出条件（"需要大面积覆盖内部结构"）在"直接用 antd `Dialog`"和"退一步用
`CenterPopup`+`Mask` 自己拼"这两条路径上都成立：两条路径都要从零补齐 a11y/焦点，且都会引入不需要
的动效、或更复杂的滚动锁定，除非再花功夫去关掉或覆盖。本组件的自研实现在动效和滚动锁定这两点
上都更简单（没有过渡动画；`document.body.style.overflow` 锁定），代价是没有 antd
`useLockScroll` 那种 iOS 触摸滚动穿透兼容——这在原型阶段可以接受，阶段 5
生产化时应该重新评估要不要单独补上。

## 决策：遮罩点击行为

没有自定义内容（`children`，即反馈类/确认类结构）时点击遮罩触发 `onClose`——反馈类、确认类的
用法示例都允许点遮罩关闭。有自定义内容（`children`，即输入类结构）时点击遮罩
**不**触发 `onClose`，避免用户已经输入的内容被一次误触清空——三个用法示例里，
唯一不允许点遮罩关闭的恰好就是输入类示例（修改备注）。

这个判断依据"是否有 `children`"而不是"是否是确认类"：确认类示例（删除确认）也允许
点遮罩关闭。如果之后需要"确认类也不许点遮罩关闭"的更严格规则，需要重新评估
（见 task-10-report.md 的 concerns）。

## 决策：焦点管理

打开时：记录当前聚焦的元素（关闭后恢复），并把焦点移入弹窗：

- **有自定义内容（`children`，即输入类结构）且内容里有可聚焦元素**：聚焦其中**第一个**（`Dialog`
  内部叫"内容插槽"，即标题+正文+`children` 所在的容器，不含 action 按钮）——WAI-ARIA APG 对"数据
  录入对话框"的建议是聚焦首个字段，对输入类结构来说就是输入框本身。
- **其余情况**（反馈类/确认类结构；或输入类结构里 `children` 只是纯展示内容、没有可聚焦元素）：
  `actions` 不为空时聚焦**最后一个** action 按钮（布局上通常是主操作/确认操作的位置），否则聚焦
  弹窗容器本身（`role="dialog"` 元素，`tabIndex={-1}`）。

**fix round 1（P3-R18）修正**：之前不管有没有自定义内容，一律走第二条规则，导致"修改备注"这个输入类
示例打开时聚焦到"保存"按钮而不是输入框——违反了 WAI-ARIA APG 的建议，也是 fix round 1 review 指出的
问题。已按 TDD 补一条打开输入类示例、断言 `document.activeElement` 是输入框本身的浏览器测试
（`test/browser/overlays.test.tsx`），修复前先确认它是红的。

打开期间：Tab/Shift+Tab 只在弹窗内的可聚焦元素之间循环（焦点陷阱），越过首尾时回绕，不会跑到弹窗
外的页面内容上。

关闭时（`visible` 变为 `false`，或组件卸载）：焦点回到打开前记录的元素。

全部基于原生 DOM API（`document.activeElement`/`.focus()`/`keydown` 监听）实现，不引入第三方
focus-trap 库——antd 没有提供任何可复用的部分（见上方自研决策）。

**Track C（fix-wave.md）**：上述焦点移入/陷阱/归还与 Escape 关闭，改为消费共享的
`useOverlayFocus`/`useEscape`（`packages/ui/src/behavior/`，与 Menu/ImageViewer/Sheet 同一份
实现），行为与上面描述完全一致；本组件原来自己维护的 `focusableElements`/`FOCUSABLE_SELECTOR`
删除，改用 hook 内部同名的共享版本。Escape 现在是浮层栈式的：如果这个弹窗内部又弹出了别的浮层
（如一个 `Menu`），同时按 Escape 只关最上面那一层。

## 决策：打开时额外锁定设备容器的滚动信号（Track C）

`document.body.style.overflow = 'hidden'`（见上）只挡得住**真实浏览器视口**的滚动。预览/测试/导出
运行在 `DeviceProvider` 的「手机框」里时，页面模板自己的内容区（如
`packages/blocks/src/templates/secondary` 的 `.overflow-y-auto`）是一个独立的滚动上下文，`body`
的 `overflow:hidden` 锁不到它——用户理论上仍能拖动弹窗背后的页面内容。新增
`useDeviceScrollLock(visible)`（`device/DeviceProvider.tsx`）：打开时向所属 `DeviceProvider` 请求
一个"滚动应该锁定"的信号，页面模板自己的可滚动容器用 `useDeviceScrollLocked()` 读取这个信号、
决定要不要把自己的 `overflow-y` 切成 `hidden`。计数式实现（不是单个布尔量）：同时开着多个浮层时，
只要还有至少一个在请求锁定就保持锁定，不会因为其中一个先关闭就提前解锁。`ui` 不能反向依赖
`blocks`（依赖方向 `tokens ← ui ← biz ← blocks`），所以这是一个"谁请求、谁读取"的 Context，不是
`ui` 直接去操作 `blocks` 的某个具体节点。

## 决策：字重通过两个完整的 typography 组件值表达，不是"基准值+覆盖"

`primary`/`danger` 两个 tone 的按钮字重（600，Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915）和 `secondary` 的
字重（400）size/行高完全相同，只有字重不同。设计变量的 `font` 简写在构建期已经把字重
/字号/行高/字族合并成一个不可拆分的字符串（`vars.dialog.buttonText` 只暴露一个 CSS 变量），组件
运行时没办法"引用基准值、只覆盖字重"，因此登记为两个完整的组件值：`dialog.button-text`
（常规基准，secondary 用）与 `dialog.button-text-strong`（半粗，primary/danger 用）。

## 决策：卡片内文字区/输入框宽度不重复登记

设计稿里"文字区"和"输入框"两处宽度都是 272。272 = 卡片宽度
320（`dialog.width`）− 左右内边距 24×2（`space.24`），是一个可以从其它已登记数值推导出来的宽度，
不是独立的设计决策。本组件用布局表达（内容区 `width: 100%`），不重复登记这个可推导值。

## 决策：输入类结构使用 Input 组件

`dialog.demos.tsx` 的 `input` 示例用 ui 的 `Input` 组件（`type="text"` 默认样式）+ 一个视觉隐藏
（`sr-only`）但保留可见文案的外部 `<label htmlFor>` 关联（`Input` 本身不渲染 label，见其
rules.md）。`Dialog` 本身不关心 `children` 里具体是什么，只按"有没有 children"决定内容区间距
（8/16）与遮罩是否可点击关闭——`Input` 落地前后 `Dialog.tsx` 本身都不需要改动，只有
`dialog.demos.tsx` 的示例内容变化。

**Input 的视觉与临时原生 `<input>` 的差异**：临时实现用 `bg-page`/`rounded-6`/`p-12`（12px 内边距）；
`Input` 组件按其自身规则（见 `input/rules.md`）用 `bg-page`/`rounded-6`/`p-9`（9px 内边距，来自
Figma「备注」屏几何测量）+ 文字色改用 `text-primary`（原来是 `text-secondary`）+ 新增清除按钮
（有值时出现）。内边距从 12 变成 9、文字颜色变化、清除按钮的出现，是这次 Dialog `input` 示例基准图
变化的全部原因，见 task-13a-report.md 的截图对照。

## 决策：文字区上下留白

卡片里文字区（标题、正文、自定义内容）上下各留 32（`space.32`），文字在按钮行上面的区域里垂直居中。依据 Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915：
组件集的 8 个变体（反馈类、带说明文本、最大高度、输入类、确认类的警示按钮/双按钮/双按钮文字过长/多按钮）文字区上内边距都是 32，文字区与按钮行之间
都是卡片自动布局的间距 32。原来只实现了上面的 32、漏了下面这 32，文字贴着按钮行的上边线、整体偏上——设计负责人 2026-10-14 指出
「弹窗标题看上去没有垂直居中」。实现写成文字区的下内边距（`py-32`），不是卡片的子项间距：有按钮时两者一样；没有按钮时（API 允许，Figma 没有这个变体）
文字到卡片下沿也是 32，上下仍相等。

## 组件文档里的示例

组件文档的示例与「全部组件」的缩略图里只画弹窗卡片本身（没有遮罩、不占满整屏）；在页面里用的时候照旧是带整屏遮罩、居中弹出的浮层。

## 示例

```tsx
import { Dialog, DeviceProvider, Input } from '@ddmc-ds/ui'

// 反馈类
<DeviceProvider>
  <Dialog
    visible={open}
    description="订单已提交，预计30分钟内送达"
    actions={[{ key: 'ok', text: '知道了' }]}
    onSelect={() => setOpen(false)}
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
  onSelect={({ key }) => { if (key === 'confirm') handleDelete(); setOpen(false) }}
  onClose={() => setOpen(false)}
/>

// 输入类
<Dialog
  visible={open}
  title="修改备注"
  actions={[
    { key: 'cancel', text: '取消', tone: 'secondary' },
    { key: 'save', text: '保存' },
  ]}
  onSelect={({ key }) => { if (key === 'save') handleSave(note); setOpen(false) }}
  onClose={() => setOpen(false)}
>
  <Input className="w-full" value={note} onChange={({ value }) => setNote(value)} placeholder="请输入门牌号" aria-label="门牌号" />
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

## 圆角（2026-11-04）

用户确认四角圆角为 18px，通过 dialog.radius 引用 dimension.18，浅深色一致。
