# 键盘（Keyboard）使用规则

> ddds 参考：`~/App/ddds/src/components/键盘/键盘.tsx`（Figma node `248:72583`）。**仅用于原型示意，
> 不是可输入的键盘**：不响应任何点击/键入，内部没有一个可聚焦元素。

## 什么时候用

在 mockup / 文档站示例中，需要展示 iOS 系统键盘弹出状态时使用（如搜索页、输入地址页的截图示意）。

## 什么时候不用

- 真实 App 内无需手动添加，键盘由系统自动弹出
- 页面截图中没有键盘交互场景时 → 不用此组件
- 想要一个真的能输入的控件 → 用 `Input`/`TextArea`，这两个组件底部弹出真实系统键盘，不需要
  `Keyboard` 参与

## 变体选择

| 场景 | mode |
|------|------|
| 默认文字输入（首字母大写） | `upper`（默认） |
| 连续输入状态 | `lower` |
| 数字/特殊字符输入 | `symbol` |

## 关键 Props

- `mode`：决定当前显示的键位布局，默认 `upper`
- 底部已内置 `<HomeIndicator mode="light">`，**不要**在外面再叠加一个 `<HomeIndicator>`
  （`home-indicator/rules.md`"常见误用"一节已经预留了这条迁移说明）

## 决策：无障碍——单个 image-like 元素

task-13-rulings.md 13a 裁决 6 要求"不是可输入的键盘"这个事实必须在契约和无障碍树里都能读出来：

- 契约 `summary` 直接写"仅用于原型示意的 iOS 系统键盘弹出态 mockup，不是可输入的键盘"
- 最外层容器 `role="img"` + `aria-label={ariaLabel}`（`ariaLabel?: string`，默认「键盘（示意）」，
  可覆盖——CONVENTIONS.md §5，Track B 收口：这处硬编码字符串曾在 Track A 记录为"未处理"），把整个
  键盘对无障碍树暴露成**一个**元素，默认情况下屏幕阅读器读到的是"键盘（示意），图像"，不会逐个
  朗读 26 个字母键
- 内部整棵子树额外包一层 `aria-hidden`——双重保险：即使某些辅助技术对 `role="img"` 仍然下钻子树，
  `aria-hidden` 确保键位文字/图标不会被单独朗读到
- 内部不含任何 `<button>`、任何 `tabindex`：所有按键都是纯展示的 `<span>`，Tab 键会完全跳过整个
  键盘（浏览器测试 `test/browser/components.test.tsx` 断言了这一点）

## 决策：没有导出资产，按新约定重绘

ddds 键盘.tsx 没有 `assets/` 文件夹——全部图形（Shift 箭头、删除、表情、听写四个图标）都是 ddds
自己手写的内联 SVG 子组件，不是导出的图片资产。P3-R19"逐字节搬运导出资产"这条规则的前提
（"ddds 提供了导出产物"）不成立，因此本组件按新约定重绘：字母/功能键文案用文字，需要图形的地方
复用/新增到共享 `Icon` 库（详见下一节），不写内联 SVG（`icon/rules.md`"禁止内联 SVG，无例外"）。

## 决策：功能键图标

ddds 用四个手写的内联 SVG 子组件画 Shift、删除、表情、听写。按图标库现状逐一核对：

| ddds 图形 | 处理方式 | 理由 |
|---|---|---|
| 听写（麦克风） | 复用既有 `Microphone` 图标 | 形状（圆角矩形+弧线+竖线）与 ddds `DictationIcon` 一致，无需新增 |
| Shift（上箭头/房子形状） | fix round 1（P3-R22 裁决）：**新增** `Shift`（描边，小写/未激活）与 `Shift filled`（实心，大写/激活）两个图标（`src/icon/svg/Shift/`、`src/icon/svg/Shift filled/`，各 4 个尺寸），替换早期版本复用的 `TriangleUp` | 直接从 ddds `ShiftIcon`（键盘.tsx 第 26-38 行，`viewBox 19×16`，`d="M9.5 0.5L18.5 9.5H13.5V15.5H5.5V9.5H0.5L9.5 0.5Z"`）derive：选 24 作为 ddds 几何原样落地的基准尺寸——19×16 的框居中放进 24×24（水平留 2.5px、垂直留 4px 等宽边），描边宽度直接取 ddds 的 1.4px；12/16/32 三档在这个 24 基准上整体等比缩放（比例 0.5/0.667/1.333，坐标与描边宽度一起缩放，见 task-13a-report.md「Fix round 1」的逐尺寸 SVG）。小写模式渲染 `Shift`（纯描边 `stroke-linejoin:round`，对应 ddds `active=false` 时 `fill:'none',stroke:'#000'`），大写模式渲染 `Shift filled`（纯 `fill`、无描边，对应 ddds `active=true` 时 `fill:'#000',stroke:'none'`）——两种状态的形状与视觉区分都还原了，不再是早期版本"两种模式共用同一个实心三角形"的简化 |
| 删除（气泡+叉号） | fix round 1（与 Shift 同批修复，同一套推导方法）：**新增** `Backspace` 图标（`src/icon/svg/Backspace/`，4 个尺寸），替换早期版本复用的 `Close` | 直接从 ddds `DeleteIcon`（键盘.tsx 第 40-47 行，`viewBox 24×17`：气泡 `d="M8.5 1H23V16H8.5L1 8.5L8.5 1Z"` 描边 1.3px + 内部叉号 `d="M12 5.5L18.5 11.5M18.5 5.5L12 11.5"` 描边 1.5px）derive：ddds 原始宽度已经是 24（与图标尺寸阶梯天然吻合），选 24 作为基准，把 17 高的框在 24×24 里居中（垂直各留 3.5px），两条路径的描边宽度都直接取 ddds 原值（1.3/1.5）；12/16/32 三档整体等比缩放（0.5/0.667/1.333） |
| 表情（笑脸） | **新增** `Emoji` 图标（`src/icon/svg/Emoji/`，4 个尺寸） | 图标库里没有任何笑脸/表情类图形；这是唯一真正需要新画的图形。路径数据从 ddds `EmojiIcon`（键盘.tsx 第 49-58 行，`viewBox 27×27`：圆 `cx=13.5,cy=13.5,r=12`+两个眼睛圆点+一段微笑弧线）按目标尺寸/27 的比例等比缩放到 12/16/24/32 四档（缩放系数 0.4444/0.5926/0.8889/1.1852，与图标库里 `Microphone`/`circle-Close` 等既有图标"每个尺寸单独等比缩放坐标"的做法一致，不是简单换外框尺寸）；描边宽度沿用库内惯例（12/16 省略走默认值 1，24 用 1.5，32 用 1.75，与 `Microphone` 一致） |

四个图形统一通过外层 `aria-hidden` 容器的 `color: vars.keyboard.keyText`（纯黑 `#000000`，见下方
「决策：颜色与排版」）继承 `currentColor`，不用单独的图标颜色 className。

## 决策：颜色与排版

`get_metadata`/ddds 源码能给出精确数值的地方直接登记为组件值（`packages/tokens/src/component/keyboard.json`），citations 见该文件每个字段的 `$description`：

- `keyboard.bg`（背景）、`keyboard.backdrop-blur`（模糊半径 54px）、`keyboard.key-secondary-bg`
  （功能键背景 `#ADB3BC`）、`keyboard.key-text`（按键文字纯黑 `#000000`，与本设计系统
  `color.text.primary`#1A1A1A 不同，不能复用）、`keyboard.key-radius`（4.6px）、`keyboard.key-shadow`
  （按键投影，原始 CSS 字符串，做法同 `switch.thumb-shadow`）
- 字母键排版 `keyboard.letter-upper`/`letter-lower`、功能键排版 `keyboard.fn-label-short`/
  `fn-label-long`：字族是 ddds 源码里的系统字体字面量（`-apple-system, 'SF Pro Display'/'SF Pro
  Text', 'Helvetica Neue', sans-serif`），**不别名到 `font.family.base`**——这是在还原 iOS 系统
  键盘本身的字体，不是本设计系统的中文 UI 字体，装饰性/场景专属字面量字族早有先例（见
  `dingdong-features.tile-label-text`）；字距（`letterSpacing`）字段是 typography 组合值早就支持
  的可选字段（`packages/tokens/scripts/build.ts` 的 `typographyLetterSpacing()`，先例见
  `location-bar.welfare-stamp-text`），不是新增能力
- 字母键（大写/小写）、功能键（短/长文案）分别登记两档完整 typography 值而不是"基准值+覆盖"：
  原因与 `dialog.button-text`/`button-text-strong` 相同——`font` 简写在构建期已经把字重/字号/行高/
  字族合并成一个不可拆分的字符串
- `keyboard.fn-key-wide-width`（85.5px，123/ABC/return 三个键）、`keyboard.emoji-row-padding-top`
  （17px）：不在通用尺寸阶梯范围内，登记为组件值；其余间距/宽高（42px 键高/键宽、5/6/8/9/12/14/24px
  各处间距与内边距）都复用既有通用阶梯（`space.*`/`size.*`），没有新增

## 无障碍测试覆盖

`test/browser/components.test.tsx`「Keyboard」一节验证：暴露成单个 `role="img"` 元素；Tab 键完全
跳过（前后各放一个真实按钮，断言焦点直接从前一个跳到后一个）；内部零 `<button>`；`aria-hidden`
包裹内部结构；三种模式各自的按键内容正确。

## 示例

```tsx
import { Keyboard } from '@ddmc-ds/ui'

// 搜索框聚焦，展示键盘弹出态
<Keyboard mode="upper" />

// 已输入内容，切换小写
<Keyboard mode="lower" />
```

## 常见误用

- 在 `Keyboard` 下方额外添加 `<HomeIndicator>`（内部已内置，重复叠加）
- 用于真实输入交互（此组件是静态 mockup，不响应实际键入事件，也没有可聚焦元素）

## 可替代组件

无。键盘仅用于 mockup 展示，无业务替代场景。
