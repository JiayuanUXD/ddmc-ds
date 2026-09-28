# 跨组件 API 约定

阶段 3 修复轮 Track A 产出（`final-review.md` I1/I6 与命名漂移类 minor 项、`fix-wave.md` Track A）。
本文件是 ui 层组件对外 API 的统一约定，`packages/ui/src/*` 的每个契约与组件实现都要遵守；`biz`/
`blocks` 在组合 ui 组件、暴露自己的回调/事件时同样参照这份约定（"跨组件"不止跨 ui 内部，也包括
ui→biz→blocks 的传递链）。这份约定会带入阶段 4，新组件在写契约前先读这里。

与 `component-standard.md`/`global-constraints.md` 冲突时，以后两者为准并在任务报告里指出冲突——
但截至本次修复轮没有发现冲突。

---

## 1. 回调载荷（payload）：不是没有，就是恰好一个 plain object

每个回调（`ContractCallback`/组件 TS props 里的 `onXxx`）只有两种合法形状：

- **没有载荷**：`onClose?: () => void`，契约里 `payload` 字段不写；
- **恰好一个 plain object 参数**：`onChange?: (payload: { value: string }) => void`，契约里
  `payload: z.object({ value: ... })`。

**禁止位置参数**（`onChange(value)`、`onChange(checked)`、`onChange(index)` 这种直接传裸值），
也禁止多参数（`onChange(key, order)`）。原因：

- `defineContract`/`ContractCallback.payload` 的类型注释本来就规定"不传 payload＝这个回调没有参数"
  （`contract/define-contract.ts`）；一旦组件实际实现传了裸值却不声明 payload，契约与实现就说了两件
  不一样的事，文档站/AI 提示按契约生成的调用示例是错的（I1）。
- 页面楼层把 ui 回调接到 `ctx.handler(event)`/`ctx.emit(event, payload)` 上，`page/src/refs.ts` 的
  `lookupEvent` 只按对象字段路径下钻（`$event.value` 这种写法）；回调传裸值的话，页面配置根本没有
  字段名可以引用，等于没法给这个值起名字。
- 载荷即使只有一个字段，也要包成 `{ value }`：字段名让调用点自解释（`onChange({ value })` 比
  `onChange(value)` 更容易在不看类型定义的情况下看懂"这是变化后的新值"），并且给未来加第二个字段
  （比如 `{ value, source }`）留出不破坏调用签名的空间。

修复前 12 个回调违反这条规则（契约不声明 payload 但实现传参，或契约声明的 payload 形状与实现实际
调用方式不一致）：`Tabs.onChange`、`TabBar.onChange`、`Menu.onSelect`、`Dialog.onAction`（现
`onSelect`）、`Switch.onChange`、`Cell.onSwitchChange`、`Input.onChange`、`TextArea.onChange`、
`Swiper.onIndexChange`、`ImageViewer.onIndexChange`（以上 10 个：契约完全没声明 payload，实现却传参）、
`Stepper.onChange`、`QuantityControl.onChange`（这 2 个：契约声明了 `{ value }`，实现却调用
`onChange(value)` 位置参数）。全部已在本轮改为对象载荷，契约同步声明 `payload`。

## 2. 回调命名

| 语义 | 命名 | 载荷 |
|------|------|------|
| 主操作/唯一的点击目标 | `onPress` | 无 |
| 次要点击目标（同一组件里除主操作外的其它可点区域） | `on<Target>Press`，如 `onCartPress`、`onSharePress`、`onAddressPress`、`onMessagePress`、`onActionPress`、`onButtonPress`、`onScopePress` | 无（如需要携带信息，视场景决定，目前全部实例都不需要） |
| 值发生变化 | `onChange` | 变化后的新值，`{ value }`/`{ checked }`/`{ key, order }` 等 |
| 主动关闭/退出浮层 | `onClose` | 无 |
| 从一组条目里选中/激活某一项（选中后不一定关闭） | `onSelect` | 该项的标识，`{ key }` |

`onPress`/`on<Target>Press` 与 `onSelect` 的边界：**只有一个不可再分的点击目标** → `onPress`；
**同一组件里有多个同类目标、且需要知道点的是哪一个** → `onSelect` 带 `{ key }`。`on<Target>Press`
是前一类的特化：当一个组件里除了主 `onPress` 之外还有别的、各自独立、不需要互相区分"是哪一个"的
次要点击点时，用 `on` + 目标名 + `Press` 分别命名（每个目标各自一个回调，不需要靠参数区分）。

**`onAction` 弃用，按上表拆成两种情况**（原 minor："NoticeBar `onAction`（无 payload）与 Dialog
`onAction({key})` 冲突"）：

- `NoticeBar`：CTA 按钮是这个通知条上*唯一*的一个"操作"点击目标（关闭图标是另一个独立目标，已经叫
  `onClose`），属于"次要点击目标"（相对整条通知条而言，通知条本身不是 `onPress` 目标）——
  `onAction` → **`onActionPress`**，不带 payload。
- `Dialog`：`actions` 是一个数组，`onAction` 原本就是"点击其中一个 action，告诉调用方点的是哪一个"，
  属于"从一组条目里选中"——`onAction({key})` → **`onSelect({key})`**，与 `Menu.onSelect({key})`
  统一成同一种"多项选一"回调命名+载荷形状。

按这个规则，以后新增"一组可点条目，需要区分点的是哪个"一律叫 `onSelect`；"这个组件/这个位置只有
一个操作，不需要区分"一律叫 `onPress`（或 `on<Target>Press`），不再使用语义模糊的 `onAction`。

## 3. 回调一律可选；非受控组件不传 `onChange` 也能用

所有回调 prop（含 `onChange`）都是可选的（`onChange?:`，不是 `onChange:`）。非受控组件
（`defaultValue`/内部 state 维护当前值）不传 `onChange` 时必须仍然能正常交互（能勾选、能翻页、能
切换 tab），只是调用方收不到变化通知——这是"只做展示/demo 不接状态"的合法用法（mockup、故事书示例），
不应该被当成错误强制要求必传。

本轮把 `Tabs`/`TabBar`/`SegmentedFilter`/`Input`/`TextArea` 的 `onChange` 从必填改成可选（原先这
5 个是 35 个回调里仅有的"回调必填"的例外，没有一致的理由）。`Stepper`/`QuantityControl`/
`SelectButton`/`Switch` 的 `onChange` 本来就是可选的，作为参照标准保留不变。

不可选的例外：`Dialog.onClose`、`Sheet.onClose`、`ImageViewer.onClose`——这三个浮层组件的
`visible` 完全由调用方持有，组件自己不维护"要不要显示"的内部状态（不像 `Tabs`/`Switch` 有
`defaultValue`/内部 state 兜底），没有 `onClose` 调用方就永远没有机会把 `visible` 置回
`false`，浮层会变成打不开也关不掉的死胡同，因此这三个保持必填。

## 4. 没有回调的值控件：OptionalPressable 语义（P1-R11），不是假按钮

延续阶段 1 的 P1-R11（`packages/ui/src/pressable/rules.md`）：一个可选的点击/切换回调缺席时，
组件要么渲染成**不可交互**（用 `OptionalPressable`：视觉不变的 `<span>`，不进 Tab 顺序），要么在
"这个控件本来就该一直可聚焦、只是这次没人接线"的场景下用 `aria-disabled` 表达"存在但暂时不响应"，
但绝不能出现"看起来是按钮/开关、Tab 能聚焦到、按下去却什么都不发生"的假控件。

本轮新覆盖到值控件：`Cell` 的开关/单选行（`trailing="switch"`/`"select-button"`）与独立的
`SelectButtonOption` 原子——这两处此前虽然回调是可选的，但没有回调时仍然渲染原生可聚焦控件。现在：

- `Cell` 的 `trailing="switch"` 行内部就是 `<Switch>`，`Switch` 本身没有"只读展示"模式，因此
  `Cell` 不对这一分支做额外处理——`Switch` 组件自身在无 `onChange` 时仍可切换内部非受控状态（这是
  "回调可选，非受控仍可用"的第 3 条约定，不是 P1-R11 要处理的"假按钮"问题：切换本身有真实效果，
  只是调用方收不到通知）。
- `SelectButtonOption`（`Cell` 的 `trailing="select-button"` 行内部使用）：`onClick` 更名
  `onPress`（见第 2 节），语义不变——`state="disabled"` 时原生 `disabled`（不聚焦），`onPress`
  缺席但 `state!=="disabled"` 时仍是一个可聚焦、点击后调用 `undefined` 的原生 `<button>`——这与其它
  组件的 `onPress?` 处理方式一致（`Pressable` 系列组件里，可选 `onPress` 缺席时 `onClick` 直接是
  `undefined`，浏览器原生按钮在没有 click handler 时点击/Enter/Space 均无副作用但仍可聚焦，这是
  "单选控件，聚焦是导航的一部分"与"纯展示图标按钮，没有存在意义的假按钮"两类场景的既有区分，
  沿用 `SelectButton`（组）自身一贯的 radiogroup 可聚焦但可能未接线的处理方式，不属于本轮改动范围）。

**Stepper/QuantityControl 到达 min/max 边界时的减/加号**：改用 `aria-disabled`，不再用原生
`disabled`（第 6 节展开）。

## 5. 无障碍名称：可覆盖的 prop + 有上下文的默认值，不写死字符串

`aria-label` 类无障碍名称必须能被调用方覆盖，默认值尽量带上上下文，而不是在组件内部写死一个不能改
的中文字符串。本轮修正 3 处硬编码：

- `TabBar`：`role="tablist"` 的 `aria-label` 原来硬编码 `"主导航"`，现改为 `ariaLabel?: string`
  prop，默认 `"主导航"`（应用只有一个主 TabBar 时默认值就够用；多实例/自定义场景可覆盖）。
- `Menu`：`role="menu"` 容器的 `aria-label` 原来硬编码 `"更多操作"`，现改为 `ariaLabel?: string`
  prop，默认 `"更多操作"`。
- `Stepper`/`QuantityControl`：减/加号原来硬编码 `"减少"`/`"增加"`，没有说明是在减少/增加*什么*。
  两者都新增 `itemLabel?: string`（可选的条目上下文，如"商品"、某个具体商品名）：不传时默认名称
  仍是 `"减少"`/`"增加"`；传入后默认名称变成 `"减少{itemLabel}数量"`/`"增加{itemLabel}数量"`
  （如 `itemLabel="有机鸡蛋"` → `"减少有机鸡蛋数量"`）。这不是一个独立的 `aria-label` 覆盖 prop，
  而是"让默认值本身带上下文"——两个按钮的无障碍名称无法用同一个 `aria-label` 覆盖（一个减一个加），
  `itemLabel` 是让两者的默认值同时变得有意义的最小 API。

其余组件已经遵循这条约定（如 `CartButton`/`Switch`/`Pressable` 的 `aria-label?` 覆盖 prop、
`SelectButton`/`Tabs`/`Swiper` 的必填 `aria-label`/`'aria-label'` 由调用方按场景传入），不在本轮
改动范围内的硬编码无障碍名称（如 `NoticeBar`/`Notification` 关闭图标固定"关闭通知"、`LocationBar`
消息图标固定"消息"、`ImageViewer` 关闭按钮固定"关闭"、`Keyboard` 固定"键盘（示意）"）本轮不处理——
这些只有一份、语义单一、没有"上下文"可加
（不像 Stepper/QuantityControl 那样"减少/增加"背后还有个"减少什么"的问题），是否也要开放成 prop
留给后续按需处理，不在 `final-review.md` 点名的范围内。

## 6. 布尔开关 vs 视觉状态枚举：禁用态统一用独立的 `disabled: boolean`

一个组件如果同时有"是否禁用"和其它正交的视觉/行为变体，"是否禁用"用独立的 `disabled?: boolean`
prop，不要把 `"disabled"` 塞进一个视觉状态的枚举当成员——枚举成员应该是互斥的视觉变体，"能不能用"
是另一个维度，两者混在一个字段里会让"当前是不是禁用"和"当前是哪个视觉变体"绑死，无法表达"某个视觉
变体 + 禁用"这种组合（即使当前 ddds 视觉没有这个组合，API 形状也不应该提前排除它），也和库里其它
组件（`Switch`/`Stepper`/`Input`/`TextArea`/`SelectButton` 都是"独立布尔 `disabled` + 正交的其它
枚举"）不一致。

本轮修正：`CartButton.state` 原来是 `'default' | 'out-of-stock' | 'disabled'` 三态揉在一个枚举里；
改为 `state?: 'default' | 'out-of-stock'`（默认 `'default'`）+ 新增 `disabled?: boolean`
（默认 `false`）。`disabled=true` 时视觉/无障碍名称/是否触发 `onPress` 与原来 `state="disabled"`
完全一致（旧的 `"disabled"` 视觉不区分 `state` 是 `default` 还是 `out-of-stock`，新 API 下
`disabled` 视觉同样与 `state` 无关，覆盖它）——迁移只需要把 `state="disabled"` 替换成
`disabled`（`state` 省略或改成实际的 `default`/`out-of-stock`）。

不属于本条整改范围：`SelectButtonOption`/`SelectButtonMark` 的 `state: 'unselected'|'selected'|
'disabled'`（与 `Cell.radioState`）——这两处不是独立注册的契约组件，是 `SelectButton`（组）内部
用来驱动"选中态圆点"这一个纯展示层的呈现状态；`SelectButton`（组）自己对外暴露的是正交的
`disabled`（整组）与 `options[].disabled`（单项），符合本条约定，内部把两者合并成一个展示用的
`state` 再传给纯视觉的 `SelectButtonMark` 是实现细节，不是对外 API，因此不在这次"契约 API 修正"
范围内。

## 7. 徽标（badge）数据：统一叫 `badge`，取 `Badge` 组件的数据形状

任何组件需要"在图标/入口上叠加一个数量/红点/文字角标"，对外的 prop 一律叫 `badge`，形状是
`Badge` 组件 props 的一个子集（`type`/`count`/`max`/`showZero`/`text`，不含 `Badge` 自己的
`size`/`bordered`/`aria-label`/`className`——那些是渲染角标的组件自己决定的展示细节，不该由
"要不要显示角标、显示什么"的调用方逐个指定）。契约层共享同一个 zod 形状
（`packages/ui/src/badge/badge.contract.ts` 导出的 `badgeDataSchema`，TS 类型
`BadgeData`，`packages/ui/src/badge/Badge.tsx` 重新导出类型），不同组件各自 `.optional()`。

`badge` 缺席＝不显示角标；传入 `{ count: 0 }`（没有 `showZero: true`）也不显示——这是 `Badge`
组件自己现有的行为（`count === 0 && !showZero` 时返回 `null`），消费方不需要在外面再判断一次
`count > 0`，直接 `badge != null && <Badge type={badge.type ?? 'count'} ... />` 即可，与
`TabBar` 现有的 `item.badge` 用法一致。

本轮统一了 4 处：

| 组件 | 修复前 | 修复后 |
|------|--------|--------|
| `TabBar`（`items[].badge`） | `TabBarBadgeData`（本地形状，已经是对象） | 沿用同一形状，类型改名 `BadgeData`（重新导出） |
| `CartButton`（`badge`） | `number`（角标数量，0 视为不显示） | `BadgeData`（对象），语义不变，只是允许以后不局限于纯数字 |
| `NavBar`（`cartBadge`） | `number` | 更名为 `badge: BadgeData` |
| `AddToCartBar`（biz，`cartCount`） | `number`（必填） | 更名为 `badge?: BadgeData`（改为可选，不传即无角标） |

连带更名/改形状的下游：`packages/blocks/src/templates/secondary`（`cartBadge: number` →
`badge: BadgeData`，透传给 `NavBar`）、`packages/blocks/src/bottom-action-bar`
（`cartCount: number` → `badge?: BadgeData`，透传给 `AddToCartBar`）、
`content/pages/product-detail/page.json`（`BottomActionBar` 的 `cartCount` prop 绑定改成
`badge.count` 绑定同一个页面变量，页面变量本身仍是数字，`increment` 动作不变，见 §7.1）。

### 7.1 页面变量与 prop 形状是两回事

`content/pages/product-detail/page.json` 里的页面变量 `cartCount`（`vars.cartCount`，数字，
`increment`/依旧用 `{"action":"increment","var":"cartCount"}`）**不需要**因为 prop 改名/改形状
而跟着改名或改成对象——页面变量描述的是"业务上购物车有几件"，`$var` 引用可以出现在 JSON 任意深度
（`packages/page/src/refs.ts` 的 `resolveRefs`/`mapDeep` 递归解析任意层级的 `$mock`/`$asset`/
`$var`/`$event`），因此楼层的 `badge` prop 直接写成 `{"badge": {"count": {"$var": "cartCount"}}}`
即可，变量本身、`increment` 动作、`vars` 声明都不用动。这条在本次修复里被验证过，以后组件 prop
改形状不必连带假设页面变量也要重新建模，只要新 prop 形状里"要绑定变量的那个字段"能对应到一个现有
变量即可。

## 8. 触控热区（占位，Track B 补齐）

_留空——由 Track B 按 `fix-wave.md` 的方案填写：token 驱动的 CSS 命中区机制、≥ `size.touch.min`
的判定标准、相邻目标不重叠、裁切祖先下的处理方式。_

## 9. `stable` 的定义（P3-R25，供参照）

`stable` 表示同时满足：

- (a) API 符合本文件的约定；
- (b) 视觉已经和 ddds 对照过，并留有证据；
- (c) 示例覆盖了每个变体与每个状态；
- (d) 有点击与键盘测试。

token 的 `provisional` 标记是独立维度，单独治理，不影响组件的 `status`。

Track A 改完 API 后，任何已经是 `stable` 的组件都不会因为后续改动再次经历破坏性 API 变更——
Track A 自己已经按这份约定重新核对过全部当时标记为 `stable` 的组件（见 `fix-wave-report.md` 的
"Track A" 一节的对照表）。
