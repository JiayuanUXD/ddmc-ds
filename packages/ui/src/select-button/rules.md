# 选择按钮（SelectButton）使用规则

> ddds Figma node：`3460:14424`，24×24px（本组件内部的 `SelectButtonMark`/`SelectButtonOption` 与这个节点 1:1；`SelectButton`——组内可访问的选项组容器——是本任务新增的交互模式，ddds 没有对应节点，见下面「组 API 决策」）

## 什么时候用

互斥单选场景（每次只能选一个）：地址、配送时段、规格选择。

## 什么时候不用

- 开关类设置项（通知、免打扰）→ 用 `Switch`
- 数量选择 → 用 `Stepper`/`QuantityControl`
- 多选场景 → 组件层面没有多选组；单个多选勾选框用 `SelectButtonOption selectionMode="multiple"`（`role="checkbox"`，见下面「`SelectButtonOption` 的多选语义」，接手 T7）

## 组 API 决策（裁决 1）

裁决 1 给出两个选项：(a) 一个视觉原子 `SelectButton` 加一个 `SelectButtonGroup` 容器，放在同一个
目录；(b) 一个直接吃 `options` 数据的组级组件。决策过程：

1. **读 ddds 怎么用这个组件。** ddds 的 `选择按钮.tsx` 只是一个 24×24px 的裸圆点，不带任何文字/
   副标题/标签。`grep` 全仓库找不到它被用在任何"一组选项"的场景里——唯一的两处真实用法都是
   **单个、独立**的圆点：
   - `Cell`（`GroupedRow`）的「单选按钮」右侧附件类型：`<选择按钮 状态={单选状态} 类型={单选类型} />`，
     整行的标题/副标题由 `Cell` 自己提供，选择按钮只是那一行末尾的一个指示点；哪一行被选中的分组
     逻辑完全在页面/业务层（每个 `Cell` 各自独立传 `单选状态`），组件本身从不知道"组"的存在。
   - Figma 原始稿（`.superpowers/material/2026-09-23-figma-dumps/fig.xml`，「商品详情-单品/搭配
     购买2」画板）里，`选择按钮` 是叠在一整张商品卡（图片+标题+价格+步进器）左上角的小圆点，同样
     是"外部拼一个大得多的内容块，圆点只是其中一个指示器"的模式，不是"圆点+一小段文字"的组合。
   - 也就是说，ddds 从未把"圆点"和"文字标签"耦合成一个组件；耦合它们的从来是外部更大的容器
     （`Cell`/商品卡）。
2. **裁决 1 结尾的硬性要求**——不论选哪个选项，页面 JSON 都必须能整体描述"这一整个选择"，
   `options`/`value` 是数据参数、选中变化的回调带 `{ value }` 载荷——这意味着**无论选哪个结构，
   都必须存在一个吃 `options` 数组、内部管理 roving tabindex/方向键的组件**，因为键盘无障碍语义
   （`role="radiogroup"`、组内导航、跳过禁用项）天然是"整组"层面的行为，不可能只靠 N 个互相独立的
   裸圆点拼出来。
3. **落地：结构上采用 (a)，命名上做了调整。** `select-button/` 目录下有两个组件：
   - `SelectButtonOption`——1:1 复刻 ddds 视觉的独立原子（`state`/`type`/`onPress`，
     `role="radio"`），供以后需要"裸圆点"的场景复用（比如 `Cell` 的「单选按钮」附件类型迁移时，
     见 `cell/rules.md`「决策：本阶段不提供…」）。当时**没有任何页面直接用到它**——它是为了不
     丢失 ddds 已经验证过的"裸原子可以独立存在"这个事实而保留的可复用件，不是本任务的主要交付物。
     `Cell` 的「单选按钮」右侧类型（当时因为 `选择按钮` 未迁移而暂缓）是 `SelectButtonOption`
     预期的第一个消费方——它落地时不需要新造视觉，直接复用这里的 `state`/`type`/`onPress`。
     **Task 14 更新**：`Cell` 已经落地这个右侧类型（`cell/rules.md`「决策：Cell 的开关/单选按钮
     类型」），是 `SelectButtonOption` 真正的第一个消费方；为满足"无障碍名称取整行标题"的要求
     （task-14-rulings.md 裁决 2），补充了一个可选的 `'aria-label'?: string` prop（原来没有——这个
     裸圆点脱离外部容器本身没有文字，之前没有真实消费方所以一直缺这个字段，现在补上，向后兼容，
     不影响不传它的既有用法）。
   - `SelectButton`——本任务真正要交付、被注册进契约/清单/文档站的组件：`options` 数据驱动的
     `role="radiogroup"` 容器，管理受控/非受控选中值、roving tabindex、方向键导航。
   
   **命名与裁决 1 举例不同**：裁决 1 举例把原子叫 `SelectButton`、容器叫 `SelectButtonGroup`；
   这里反过来——容器叫 `SelectButton`，原子叫 `SelectButtonOption`。原因：
   - `component-standard.md` 规则 6 把「SelectButton」和 `Switch`/`Stepper`/`QuantityControl`
     并列成一组"自身完整、直接支持受控 `value`+`onChange`"的组件——这些组件没有一个是"原子+组"
     拆开的，都是单个自足组件；把"支持 `options`/`value`/`onChange` 的那个"叫 `SelectButton`
     与这条约定一致。
   - 本仓库目前每一个组件契约的 `name` 都严格等于目录名的 PascalCase（如 `stepper/` → `Stepper`，
     `quantity-control/` → `QuantityControl`）。目录只能叫 `select-button`（这是任务标题、
     CLAUDE.md 索引统一使用的名字），若契约名反而叫 `SelectButtonGroup`，会破坏这条零例外的
     约定，也会让"页面 JSON 里写 `type: 'SelectButtonGroup'`，却要去 `select-button/` 目录找"
     这种目录名/契约名不一致的情况第一次出现在本仓库。
   - `tools/structure` 的文件集检查是"存在性检查，不要求只能有这些文件"（`file-set.ts` 顶部注释；
     `Pressable.tsx` 同时导出 `Pressable`/`OptionalPressable`、只有一份契约就是先例），只是这里
     反过来：先例里"没有独立 Figma 节点/视觉变体"的是被合并进同一契约、不单独注册的那个
     （`OptionalPressable`）；这里反而是**有** Figma 节点的那个（`SelectButtonOption`）不单独
     注册契约，因为裁决 1 的"页面 JSON 必须能描述整个选择"这条硬性要求，决定了被注册进契约的
     必须是数据驱动的组（选项数组+选中值），不是裸原子——两者结构机制相同（同目录、一个契约、
     一个未单独注册契约的额外导出），但"谁被合并"的判断依据不同，这里额外说明，避免与
     `pressable/rules.md`/`tools/structure/test/repo.test.ts` 里的先例逐字对照时看起来矛盾。
   - `SelectButton` 内部渲染每一行选项时，不能直接复用 `SelectButtonOption`（它自带
     `<button role="radio">`，嵌套进组自己的 `<button role="radio">` 行里会产生无效 HTML 的嵌套
     按钮）；两者共享的是纯视觉、不带交互语义的 `SelectButtonMark`（见 `SelectButtonOption.tsx`）。

## 变体选择

**没有 `size` 变体：** Figma 里确实存在两个 16×16px 的 `选择按钮` 实例（`fig.xml:9668-9669`），但
它们出现在「我的页 福利积分」进度条的「节点」frame 里，是进度条自身的节点指示器复用了这个组件的
图形，不是 `选择按钮`/`SelectButton` 本身的一个尺寸变体——ddds 已交付的 `选择按钮.tsx` 硬编码
24×24px、没有任何 size 参数，本组件按 1:1 迁移的原则同样不提供 size 变体。

**`type`（类型，整组统一，不支持单个选项单独换主题）：**

| 场景 | type |
|------|------|
| 普通单选 | `default`（#00B740 绿色，默认） |
| 会员专属选项（绿卡专享配送时段/规格） | `green-card`（#EFD573 金色） |

**每个选项的 `disabled`（ddds「不可选」状态）：** 已售罄规格、不支持的配送时段等单个选项不可选，
与整组的 `disabled` 相互独立、可以同时成立。

**整组 `disabled`：** 整个选择场景暂时不可操作（如订单已提交，只读展示当时选的地址）——所有选项
原生 `disabled`，但**当前选中的那一项仍然显示为选中态（绿色/金色+对勾），不会被强制变灰**，
否则用户完全看不出"当时选的是哪个"，比正常显示更让人困惑；未选中的其余选项才应用「不可选」灰色
视觉。

## 关键 Props

- `options`：`{ value, label, subtitle?, tag?, disabled? }[]`——`label`/`subtitle`/`tag` 是本组件
  新增的数据字段，ddds 的裸圆点本身不带任何文字（见上面「组 API 决策」）；`subtitle`/`tag` 用于
  演示裁决 4 要求的"带副标题/标签"变体（如地址的详细门牌号、配送时段的"最快"标签），不是 ddds
  已实现的能力
- `value`/`defaultValue`/`onChange`：受控/非受控选中值，遵循 `component-standard.md` §6——受控
  `value`+`onChange`，非受控 `defaultValue`；重复选中已选中项、点击某个选项自己的 `disabled`、
  整组 `disabled` 时都不触发 `onChange`。**`onChange` 的载荷是 `{ value }` 对象，不是位置参数**
  （裁决 1 明确要求的形状，也是 CONVENTIONS.md §1 的库级约定：`Stepper`/`QuantityControl` 现在同样
  是对象参数）
- `aria-label`：**必填**，整组的无障碍名称（如"选择收货地址"），供屏幕阅读器朗读这是一个什么
  单选组——无名称的 `radiogroup` 是可访问性缺陷
- **键盘语义**（WAI-ARIA radio group 模式）：
  - roving tabindex：只有选中项能被 Tab 到；没有任何选项被选中时，Tab 落在第一个启用项上
  - 方向键（上下左右都支持，不区分横排/竖排）移动焦点的同时移动选中，越界回绕，跳过禁用项
  - 聚焦后按 Space 选中当前聚焦项——这是"没有任何选项被选中时 Tab 进组"这种场景下唯一能选中的
    办法（此时方向键还没按过，光标只是停在第一个启用项上，并不代表它已经被选中）
  - Enter/Space 的按钮激活由原生 `<button>` 自带（见下面「决策：为什么方向键之外不自己接键盘
    事件」），不需要额外代码

## 决策：为什么方向键之外不自己接键盘事件

每一行选项都是真正的原生 `<button type="button">`，Enter 和 Space 原生就会触发它的 `onClick`
（与 `pressable/rules.md`"原生按钮天生可键盘激活，不需要自己写按键处理"同样的道理）。组件只需要
在 `onKeyDown` 里额外处理原生 `<button>` 不提供的方向键（把焦点移到目标选项、同时提交选中），
不需要也不应该在 `onKeyDown` 里再手动分支处理一次 Space——那样会导致同一次按键被处理两次
（一次来自手写分支，一次来自原生 `<button>` 触发的 `onClick`）。

## 决策：圆点视觉用 CSS 圆形 div，不用原始 SVG

ddds 的 `选择按钮.tsx` 用一段内联 `<svg><circle .../></svg>` 画圆点+描边，选中态叠加一个内联
`<svg><path/></svg>` 画对勾。圆点/描边/实心填充都是**真正的正圆**（SVG `circle`，没有"圆角"这个
概念，谈不上 squircle 连续圆角平滑），用 `Squircle` 组件反而是多余的抽象（`squircle/rules.md`
自己也说"只是普通直角矩形或极小的圆角……没必要引入测量与裁切的开销"，大意相通：没有平滑需求的
正圆没必要用它）；改用一个 `border-box` 定宽高+`rounded-full`+`border` 的纯 CSS 圆形 `<span
aria-hidden>`，视觉与 ddds 的 SVG 圆完全等价（数学上圆的 stroke 描边与 CSS border-box 边框在同样
的外径/边框宽度下重合），代码更简单、也是本仓库目前唯一的圆形绘制方式（`Button`/其它组件的圆角
都是 Tailwind `rounded-*`，没有先例用原始 `<svg>` 画形状）。

## 决策：选中态的对勾图标——`Checks`（裸对勾，fix round 1 / P3-R12）

ddds 的对勾是一段裸路径（`选择按钮.tsx` 第 46 行 `M2 7.5L5 11L9 3`，无外框），叠在圆点自己画的
实心填充上。Task 7 最初选用的 `Check 2` 图标自带一圈圆形描边（图标库里所有跟"勾"相关的图标
`Check 1`/`Check 2`/`circle-Check` 都自带外框，没有裸对勾资产）——即使整体上色成 `icon-inverse`
（白色），放大截图仍能看到那圈描边在实心填充上形成一圈可见的内嵌白环，走查判定为"改颜色不能掩盖
描边"（Task 6 裁决 P3-R10 的同一条规则）。

修复：新增裸对勾图标 `Checks`（`packages/ui/src/icon/svg/Checks/12.svg`），几何直接取自 ddds：
ddds 把 `M2 7.5L5 11L9 3`（描边 1.5、圆头圆角）画在一个 10×14 的框里、框居中于 24×24 按钮，
圆点直径 18 同样居中——换算到以圆心为原点，对勾三个点是 (-3, 0.5)、(0, 4)、(4, -4)；本组件把
12px 的 `Icon` 居中放在 18px 圆点里，所以 `Checks/12.svg` 的路径是 `M3 6.5L6 10L10 2`、描边 1.5，
与 ddds 的对勾形状、大小（约 7×8）、描边粗细、相对圆心的位置逐点一致。

控制器复核（fix round 1 之后）：最初按「`Check 2` 去掉圆圈」派生的版本不可取——`Check 2` 里的
小勾是为了放进 9px 圆圈缩小过的（12px 图标里只有约 3×2），形状也不同（45° 对称勾，而 ddds 是
右侧长笔画的陡勾），放大截图里对勾明显偏小。因此改为从 ddds 路径派生：12px 是唯一有 ddds 依据
的一档（本组件只用这一档）；图标管线要求每个图标四档齐全（文档站/导出的图标子集插件按四档生成
导入），所以 16/24/32 是 12px 版本的等比放大（坐标与描边同比例：描边 2/3/4），没有独立的 Figma
出处，将来真的用到时应按 Figma 复核。
选中态现在是一个干净的实心圆 + 白色对勾，没有任何多余描边/光环。

## 决策：`SelectButtonOption` 的触控热区（Track B：CONVENTIONS.md §8）

`SelectButtonOption`（独立复用原子）固定 24×24px 命中区域，仍小于 `size.touch.min`（44px）——
final-review.md I5 点名，本轮补齐。`<button role="radio">` 上叠加 `hit-area-min` 工具类（居中
透明 `::before`，`max(100%, var(--size-touch-min))`），四周对称扩展到 44×44。这个组件唯一的真实
消费方 `Cell`（"单选按钮"右侧类型）把它放在整行末尾、右侧只有行内边距（无其它交互元素），扩展量
（每侧 10px）小于行内边距，不会侵入相邻内容；`Cell` 整行还额外包了一层 `<label>`（PARK-4，见
`cell/rules.md`），两者是正交的两套机制——`hit-area-min` 保证这个控件自身的命中盒≥44×44，
`<label>` 让点击行内其它文字也能命中它，二者不冲突。`SelectButton`（选项组）内部复用的是
`SelectButtonMark`（纯视觉标记），不是这个原子按钮，不在本次改动范围内——组内每一行本身就是
一整行宽的 `<button>`（详见上方「组 API 决策」），远宽于 44px，没有触控热区问题。

## 示例

```tsx
import { SelectButton } from '@ddmc-ds/ui'

const [addressId, setAddressId] = useState<string>()

<SelectButton
  aria-label="选择收货地址"
  options={[
    { value: 'home', label: '张三丨138****0000', subtitle: '上海市浦东新区xx路xx弄xx号' },
    { value: 'company', label: '李四丨139****0000', subtitle: '上海市黄浦区xx路xx号xx楼' },
  ]}
  value={addressId}
  onChange={({ value }) => setAddressId(value)}
/>

// 会员专属配送时段，某个时段已约满
<SelectButton
  aria-label="选择配送时段"
  type="green-card"
  options={[
    { value: 'slot-1', label: '今天 10:00-11:00', tag: '最快' },
    { value: 'slot-2', label: '明天 09:00-10:00', disabled: true },
  ]}
  defaultValue="slot-1"
  onChange={({ value }) => console.log(value)}
/>
```

## `SelectButtonOption` 的多选语义（接手 T7，复验收 §4 次要-6）

`SelectButtonOption` 加可选 prop `selectionMode?: 'single' | 'multiple'`，默认 `'single'`（`role="radio"`，行为与以前完全相同）。`'multiple'`：有 `onPress` 时渲染 `<button type="button" role="checkbox" aria-checked>`（可聚焦，点击与空格都触发）；没有 `onPress` 时渲染 `<span role="checkbox" aria-checked aria-disabled="true">`（不进 Tab 顺序，P1-R11）。两种语义视觉完全相同（同一个 `SelectButtonMark`），截图基准不变。第一批消费方：楼层 CartItemGroup 的商品勾选、CartSettleBar 的全选。测试：`packages/ui/test/browser/components.test.tsx:452`、`:469`、`:480`。`SelectButton`（选项组）的契约与行为没有变化，契约 `status` 仍是 `stable`。

## 常见误用

- 用 `SelectButton` 实现多选（此组件只有单选语义，多选用 checkbox；单个勾选框用 `SelectButtonOption selectionMode="multiple"`）
- 多选场景（购物车商品勾选、全选）用 `SelectButtonOption` 却不传 `selectionMode="multiple"`——读屏会报成单选按钮（复验收 §4 次要-6）
- 把 `Switch` 拿来做单选（语义错误：开关是 on/off，`SelectButton` 是 N 选 1）
- 不传 `aria-label`（无障碍名称是必填项，不是可选的锦上添花）
- 单个选项的 `disabled` 仍然让它响应点击（组件内部已经处理，调用方不需要、也不应该在 `onChange`
  里再手动过滤）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 开/关二态设置 | `Switch` |
| 数量输入 | `Stepper`/`QuantityControl` |
| 多选场景（单个勾选框） | `SelectButtonOption selectionMode="multiple"`（接手 T7） |
| 只需要一个不带文字、可复用的裸圆点（如 `Cell` 的「单选按钮」附件类型） | `SelectButtonOption` |
