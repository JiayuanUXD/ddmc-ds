# 菜单（Menu）使用规则

> ddds 参考：`~/App/ddds/src/components/Menu/`（Figma node `10479:16891`）。自研组件——Menu 从未
> 出现在总体架构方案 §5.3 的 antd-mobile 封装候选名单里，也没有被任何任务简报指定 `base`，从一开始
> 就按自研组件设计（不是"评估后放弃 antd"，是"从来没打算用 antd"）。

## 什么时候用

标题栏右上角"更多"按钮触发的弹出操作菜单，深色半透明背景，顶部有三角箭头指向触发器。

## 什么时候不用

- 需要全屏遮罩的操作确认 → 用 `Dialog`（Menu 无全屏遮罩）
- 非标题栏右上角的弹出位置 → 不用此组件（三角箭头样式与默认定位专为右上角弹出设计）

## Props

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `visible` | `boolean` | 必填 | 是否显示 |
| `items` | `MenuItemData[]` | 必填 | 菜单项列表 |
| `arrowRight` | `number` | 组件值 `menu.arrow-right`（18px） | 箭头距菜单右边的像素偏移，用于对齐页面上实际的触发按钮位置 |
| `onSelect` | `(payload: { key }) => void` | — | 点击/键盘激活某个菜单项时触发 |
| `onClose` | `() => void` | 必填 | 按 Escape 或点击菜单外部时触发 |
| `ariaLabel` | `string` | `"更多操作"` | 菜单容器（`role="menu"`）的无障碍名称，可覆盖（CONVENTIONS.md §5） |

`MenuItemData`：`{ key: string; label: string; icon?: IconName }`。

## 决策：Menu 与 Dialog/Sheet 的关键差异

| | Menu | Dialog | Sheet |
|---|---|---|---|
| 遮罩 | 无 | 有（`rgba(0,0,0,0.5)`） | 有（antd `Mask`） |
| 锁定页面滚动 | 不锁定 | 锁定 | antd 默认锁定 |
| 关闭方式 | Escape / 点击外部 | Escape / 点遮罩（视结构） / action | Escape 未要求 / 点遮罩 / 关闭图标 |

Menu 没有全屏遮罩，因此"点击外部关闭"不能像 Dialog 那样靠遮罩元素的 `onClick` 判断——本组件在
`visible` 为真时监听 `document` 的 `pointerdown`（Track C：原来是 `mousedown`，改用
`pointerdown` 统一覆盖鼠标/触屏/笔，不只是鼠标），用 `contains()` 判断点击目标是否落在菜单容器
（含三角箭头）之外。

**锁定页面滚动**这一行目前仍然是"不锁定"——final-review.md/fix-wave.md Track C 的滚动锁定条目只
点名了 Dialog，Menu 没有被要求跟进，本轮未处理。

## 决策：语义与键盘（WAI-ARIA menu 模式）

`role="menu"` 包一组 `role="menuitem"`，roving tabindex——只有当前"激活项"在 Tab 顺序里
（`tabIndex=0`），其余是 `tabIndex=-1`，与 `SelectButton` 的 `radiogroup` 模式同一套约定（见
`select-button/SelectButton.tsx` 的 `nextEnabledIndex`；Menu 对应的纯函数是 `wrapIndex`）。

- 打开时聚焦第一项；`onSelect` 缺席（整个菜单不可交互，mockup 场景）时没有任何一项可聚焦，退回
  聚焦菜单主体本身（`tabIndex={-1}`），与 Dialog"没有 action 时聚焦容器"同一套防御性兜底。
- `ArrowDown`/`ArrowUp` 移动焦点并越界回绕（最后一项按 `ArrowDown` 回到第一项，反之同理）。
- `Home`/`End` 跳到第一项/最后一项。
- `Enter`/`Space` 由原生 `<button>` 自带的键盘行为触发 `onClick`，不需要手动分支处理（与
  `SelectButton` 用同样的理由：ARIA `role` 只影响无障碍语义，不影响原生元素本身的键盘行为）。
- `Escape` 与点击菜单外部都关闭菜单，并把焦点还给打开前聚焦的元素（实践中就是触发这个菜单的
  "更多"按钮）。Escape 走浮层栈（Track C）：如果这个菜单是从另一个浮层里弹出来的（如
  `Dialog` 内部一个按钮打开的 `Menu`），同时按 Escape 只关最上面这一层，不会两层一起关掉。

**Track C**：焦点移入/归还与 Escape 改为消费共享的 `useOverlayFocus`/`useEscape`
（`packages/ui/src/behavior/`，与 Dialog/ImageViewer/Sheet 同一份实现）；roving tabindex 的方向键
移动（`wrapIndex`）改为消费共享的 `useRovingFocus`（与 Tabs/TabBar/SelectButton 同一份实现）。
`useOverlayFocus` 顺带给了 Menu 一个它以前没有的 Tab/Shift+Tab 焦点陷阱：由于任意时刻只有"当前激活
项"是真正的 `tabIndex=0`（其余菜单项虽然也是原生 `<button>`，但 `tabIndex=-1`），陷阱在这里的实际
效果是 Tab/Shift+Tab 都会把焦点保持在当前激活项上，不会带出菜单——不影响方向键在各项之间移动的
既有行为，两者是分别独立生效的两套键盘处理。

**决策：选中不自动关闭菜单。** `onSelect` 触发后菜单不会自己调用 `onClose`——与 `Dialog` 的
`onSelect` 同一套约定（数据驱动、由调用方的回调里决定要不要连带关闭），也匹配 antd-mobile
`Dialog` 自身 `closeOnAction` 默认 `false` 的先例。如果调用方希望选中后立即关闭，在自己的
`onSelect` 回调里把 `visible` 置为 `false` 即可。

## 决策：三角技法——clip-path 三角形，不用 CSS 边框技巧

ddds Menu.tsx 第 20-24 行用经典的 CSS 边框技巧画三角（`borderLeft`/`borderRight` 各
`7px solid transparent`、`borderBottom` `6px solid` 背景色），这是一种把边框宽度当三角形边长
使用的写死数值技巧，不是设计变量能直接表达的属性。task-10-rulings.md 裁决 5 明确不允许这种写法。

本组件改用 `clip-path: polygon(50% 0%, 0% 100%, 100% 100%)` 裁出一个真正的三角形，宽高各自登记
为组件值：`menu.arrow-width`(14px，对应 ddds 两侧透明边框之和 7+7)、`menu.arrow-height`(6px，
对应 ddds 的 `borderBottom` 高度)。两种技法在这个宽高比下视觉等效，但 `clip-path` 的尺寸是两个
真正的、可以被设计变量表达的 `width`/`height`，不是"用边框宽度伪装三角形边长"。

（另一种常见替代技法是"旋转 45° 的正方形，让一个角伸出来当箭头"——但那种技法天然是等宽等高的
45° 三角，无法还原 ddds 这种更扁的三角形（14 宽 × 6 高），所以本组件选择 `clip-path` 而不是
旋转正方形，见 task-10-rulings.md 裁决 5 给出的两个可选技法。）

## 决策：菜单宽度——自适应+上限，不复制 ddds 写死的 130px 快照

ddds Menu.tsx 第 12/32 行两处写死 `width: 130`，但同一个组件的 `rules.md`（第 17 行）明确写着
"菜单宽度自适应，最大 315px"——130 是当时示例内容（分享/添加到小组件/规则三项）测出的一个具体
宽度快照，不是设计约束本身。本组件按 `rules.md` 记录的设计意图实现：不设固定 `width`，只设
`max-width`（组件值 `menu.max-width`，315px），菜单实际宽度随 `items` 的内容自适应。

## 决策：顶部偏移——由 layout.safe-area.top + nav-bar.height 算出，不单独登记组件值（fix round 1，P3-R18）

菜单出现在标题栏正下方（task-10-rulings.md 裁决 5）。ddds Menu 组件本身不做绝对定位（Menu/
rules.md 第 18-19 行"通常配合绝对定位使用...遮罩/关闭逻辑由调用方实现"），没有给出这个偏移量本身
的具体像素值，但两个加数各自都有 ddds 直接数值，不需要推算：`layout.safe-area.top`（44px，状态栏
高度）+ 标题栏高度——ddds `标题栏.tsx` 第 4 行的注释直接写着"高度 42px（px-9 + 24px 内容）"，这是
源码自己声明的值。

fix round 1 之前，标题栏高度这部分没有对应的组件值，本组件按 `NavBar` 的内部布局公式
（2×`space.9` + `size.24` = 42px）反推出同一个 42px，再把两个加数相加的结果（86px）另外登记成一个
新的组件值 `menu.top`，rules.md 当时把这个 86px 描述成"本任务里唯一一个需要推算的取值"——这个描述
不准确：42px 本身就是 ddds 源码直接声明的值，不是反推出来的，只是当时没有把它登记成组件值，才需要
在 Menu 这边绕一圈用内部布局公式重新算一次。

fix round 1（P3-R18）把标题栏高度登记为 `nav-bar.height`（`packages/tokens/src/component/nav-bar.json`，
引用 `标题栏.tsx` 第 4 行），`menu.top` 随之直接删除（不保留废弃别名——它是本任务内部新增的值，
除了本组件没有其它消费方）。本组件现在用 `calc(var(--layout-safe-area-top) + var(--nav-bar-height))`
（`Menu.tsx` 里的 `MENU_TOP`）直接算出顶部偏移，86px 这个具体像素值不再出现在任何 JSON 或组件源码
里；`calc()` 求值结果不变，菜单的实际渲染位置和截图基准都不受影响。

`NavBar` 自己的布局（`packages/ui/src/nav-bar/NavBar.tsx`）不因此改变——`nav-bar.height` 目前只
供 Menu 消费，不是 NavBar 自己引用的尺寸（`NavBar.tsx` 里留了一行指向这个新 token 的注释，供以后
NavBar 自己需要引用高度时复用，不是本次改动的一部分）。如果未来出现标题栏高度不是 42px 的场景（比如
另一种 NavBar 变体），这个偏移量需要重新评估，但那属于"标题栏本身有几种高度"这个更大的问题，不再是
"这个值是不是估算出来的"这个问题。

## 示例

```tsx
import { DeviceProvider, Menu } from '@ddmc-ds/ui'

function MoreMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <DeviceProvider>
      {/* 页面其余内容，含触发"更多"的按钮 */}
      <Menu
        visible={open}
        items={[
          { key: 'share', label: '分享', icon: 'Share2' },
          { key: 'widget', label: '添加到小组件', icon: 'widget' },
          { key: 'rule', label: '规则', icon: 'Info circle' },
        ]}
        onSelect={({ key }) => { handleAction(key); onClose() }}
        onClose={onClose}
      />
    </DeviceProvider>
  )
}
```

## 常见误用

- 把 Menu 用在非标题栏右上角位置（三角箭头默认偏移与顶部偏移都是按这个位置设计的）
- 用 `Dialog` 替代 Menu 展示操作列表（Dialog 有遮罩，体验差异大）
- 在 `DeviceProvider` 之外单独渲染 `Menu`（浮层会退回挂到 `document.body`，预览裁切场景下位置
  不对，同 Sheet/Dialog）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 需要全屏遮罩的操作确认 | `Dialog` |

## 间接使用的设计变量

下面这条组件值本组件确实用到，但用法在组件目录之外，`pnpm manifest` 的静态扫描（只读组件目录里的代码）看不到，所以本页「设计变量」一节里没有它。2026-10-09 舍弃文档站「设计变量 · 组件值」页时补记（原来只有那个页面列得出它）。

| 设计变量 | 取值 | 用在哪里 | 为什么「设计变量」一节列不出 |
|---|---|---|---|
| `menu.arrow-right` | `18px` | `packages/ui/src/token-values.ts` 把它解析成数字 `MENU_ARROW_RIGHT_PX`，作 `arrowRight` 的默认值（见上面 Props 表） | `arrowRight` 要参与 `paddingRight` 的数值运算，只能在 `token-values.ts`（允许读解析后取值的少数文件之一）里取数字；Menu 目录里只有 `MENU_ARROW_RIGHT_PX`，没有变量路径 |
