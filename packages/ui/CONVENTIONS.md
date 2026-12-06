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
`Stepper.onChange`、`Stepper（导购与购物车统一款）.onChange`（这 2 个：契约声明了 `{ value }`，实现却调用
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

接手 T4（2026-10-01，主会话裁定第 5 条）：biz 的 `AddToCartBar` 原来的 `onAdd`/`onCart`/`onFavorite`/`onAssistant` 按本节改名——
主操作「加入购物车」叫 `onPress`，三个次要点击目标叫 `onCartPress`/`onFavoritePress`/`onAssistantPress`。透传它的
`BottomActionBar` 楼层的事件名 `add`/`cart`/`favorite`/`assistant` 是页面配置的公开接口，不跟着改。

### 2.1 楼层事件名（设计负责人 2026-12-03 确认，只约束新楼层）

第 2 节管的是组件回调（`onPress` 这一类）。楼层的事件名是**页面配置的公开接口**（`on: { <事件名>: … }`），也是 agent 生成页面时要照着写的词，取词不统一，agent 就会写出页面里根本接不上的事件。
2026-12-03 盘点（`dist-manifest/blocks.json`）：92 个楼层和骨架共声明 169 个不同的事件名、263 处。

**现状**：`<目标>Press` 最多（95 个名字）；其余是 `<目标>Change`（15）、`<目标>Close`（6）、`<目标>Select`（4），以及一批没带动词后缀的短名（`add`、`back`、`cart`、`share`、`claim`……）。同一件事有好几种叫法：

| 语义 | 现有叫法（楼层） | 取词 |
|---|---|---|
| 加购一个商品 | `add`（SearchContent、BottomActionBar、ProductWaterfall、CartFrequentPurchase、QualityChannelFeed）、`cartAdd`（CategoryView）、`productAdd`（GreenCardBenefits、RecommendMatchGrid）、`heroAdd`（NewArrivalsHeader）、`addCart`（MiniProductFeed）、`addProduct`（CartGatherPanel）、`addCombo`（ProductComboSection） | **`add`**（载荷带商品标识）；一个楼层里有多个加购目标、需要区分时用 `<目标>Add`，如 `heroAdd` |
| 点返回 | `back`（15 个，含 `secondary` 骨架）、`backPress`（RecommendMatchGrid） | **`back`** |
| 点击某个目标 | `<目标>Press`（95 个） | `<目标>Press`，不变 |
| 值变化 | `<目标>Change`（15 个） | `<目标>Change`，不变 |
| 多项选一 | `<目标>Select`（4 个）、`select` | `<目标>Select`，不变 |
| 关闭 | `<目标>Close`（6 个）、`closeNotice` | `<目标>Close`；`closeNotice` 这类动词在前的写法不再新增 |

**给新楼层的规则**（设计负责人 2026-12-03 确认采纳，只约束新建的楼层；旧楼层不改名：事件名写在页面配置里，改名要和 museai 一起约好迁移期，另行安排）：

1. 一律英文驼峰，不带 `on` 前缀，不用中文、缩写或拼音。
2. 取词顺序是「目标 + 动作」，动作只用 `Press`、`Change`、`Select`、`Close` 四个；加购固定叫 `add`、返回固定叫 `back`，这两个是上表里已经占多数的短名。
3. 载荷遵守第 1 节：没有，或恰好一个对象；选中某一项时带能区分它的标识（`{ id }`、`{ key }`）。
4. 同一个楼层里不要有两个事件表达同一件事。

## 3. 回调一律可选；非受控组件不传 `onChange` 也能用

所有回调 prop（含 `onChange`）都是可选的（`onChange?:`，不是 `onChange:`）。非受控组件
（`defaultValue`/内部 state 维护当前值）不传 `onChange` 时必须仍然能正常交互（能勾选、能翻页、能
切换 tab），只是调用方收不到变化通知——这是"只做展示/demo 不接状态"的合法用法（mockup、故事书示例），
不应该被当成错误强制要求必传。

本轮把 `Tabs`/`TabBar`/`SegmentedFilter`/`Input`/`TextArea` 的 `onChange` 从必填改成可选（原先这
5 个是 35 个回调里仅有的"回调必填"的例外，没有一致的理由）。`Stepper`/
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

**Stepper 到达 min/max 边界时的减/加号**：改用 `aria-disabled`，不再用原生
`disabled`（第 6 节展开）。

## 5. 无障碍名称：可覆盖的 prop + 有上下文的默认值，不写死字符串

`aria-label` 类无障碍名称必须能被调用方覆盖，默认值尽量带上上下文，而不是在组件内部写死一个不能改
的中文字符串。本轮修正 3 处硬编码：

- `TabBar`：`role="tablist"` 的 `aria-label` 原来硬编码 `"主导航"`，现改为 `ariaLabel?: string`
  prop，默认 `"主导航"`（应用只有一个主 TabBar 时默认值就够用；多实例/自定义场景可覆盖）。
- `Menu`：`role="menu"` 容器的 `aria-label` 原来硬编码 `"更多操作"`，现改为 `ariaLabel?: string`
  prop，默认 `"更多操作"`。
- `Stepper`：减/加号原来硬编码 `"减少"`/`"增加"`，没有说明是在减少/增加*什么*。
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
（不像 Stepper 那样"减少/增加"背后还有个"减少什么"的问题），是否也要开放成 prop
留给后续按需处理，不在 `final-review.md` 点名的范围内。

**Track B 收口（fix-wave.md Track B controller 补充范围）**：上一段点名的 5 处硬编码里，4 处已在
本轮改成可覆盖 prop，均遵循"默认值＝原来的硬编码字符串，不传时行为完全不变"：`NoticeBar`
新增 `closeAriaLabel?: string`（默认"关闭通知"）；`Notification` 同名同默认值；`ImageViewer`
新增 `closeLabel?: string`（默认"关闭"，同时驱动关闭按钮的可见文字与无障碍名称，两者保持同步，见
`image-viewer/rules.md`）；`Keyboard` 新增 `ariaLabel?: string`（默认"键盘（示意）"，与
`TabBar`/`Menu` 同一种"整组件一个 aria-label"模式）。第 5 处不是"消息图标"，是 controller 明确
点名的 `LocationBar` 视觉隐藏前缀"收货地址："——新增 `addressPrefixLabel?: string`（默认
"收货地址："），这是一段拼进无障碍名称最前面的 `sr-only` 文本节点，不是 `aria-label` 属性本身
（`LocationBar` 的地址区域从 fix round 1 起就不用覆盖式 `aria-label`，见 `location-bar/rules.md`
「决策：地址区域无障碍名称」）。`LocationBar` 消息图标固定"消息"仍未处理——不在本轮 controller
补充的 5 处清单内，留给后续按需处理。

## 6. 布尔开关 vs 视觉状态枚举：禁用态统一用独立的 `disabled: boolean`

一个组件如果同时有"是否禁用"和其它正交的视觉/行为变体，"是否禁用"用独立的 `disabled?: boolean`
prop，不要把 `"disabled"` 塞进一个视觉状态的枚举当成员——枚举成员应该是互斥的视觉变体，"能不能用"
是另一个维度，两者混在一个字段里会让"当前是不是禁用"和"当前是哪个视觉变体"绑死，无法表达"某个视觉
变体 + 禁用"这种组合（即使当前设计稿没有这个组合，API 形状也不应该提前排除它），也和库里其它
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

接手 T4（2026-10-01，主会话裁定第 5 条）又统一了 2 处：`ProfileOrderBelt`（楼层，`items[].badge`）由 `number` 改为
`BadgeData`；`PrimaryTemplate`（一级页骨架）的 `cartBadge`（`number | string`）更名为 `badge: BadgeData`，照上面
SecondaryTemplate 的改法原样透传给底部 `TabBar` 的购物车 Tab。四个一级页的页面配置按 §7.1 的写法改为
`"badge": { "count": { "$var": "cartCount" } }`，页面变量本身不变。

### 7.1 页面变量与 prop 形状是两回事

`content/pages/product-detail/page.json` 里的页面变量 `cartCount`（`vars.cartCount`，数字，
`increment`/依旧用 `{"action":"increment","var":"cartCount"}`）**不需要**因为 prop 改名/改形状
而跟着改名或改成对象——页面变量描述的是"业务上购物车有几件"，`$var` 引用可以出现在 JSON 任意深度
（`packages/page/src/refs.ts` 的 `resolveRefs`/`mapDeep` 递归解析任意层级的 `$mock`/`$asset`/
`$var`/`$event`），因此楼层的 `badge` prop 直接写成 `{"badge": {"count": {"$var": "cartCount"}}}`
即可，变量本身、`increment` 动作、`vars` 声明都不用动。这条在本次修复里被验证过，以后组件 prop
改形状不必连带假设页面变量也要重新建模，只要新 prop 形状里"要绑定变量的那个字段"能对应到一个现有
变量即可。

## 8. 触控热区

阶段 3 修复轮 Track B 产出（`final-review.md` I5/PARK-4、`fix-wave.md` Track B）。一个可交互元素
如果视觉尺寸小于 `size.touch.min`（44px），必须在不改变任何可见像素的前提下把可点击/可触摸范围
扩大到至少 44×44——这是一条独立于视觉设计的无障碍/可用性约束（WCAG 2.5.5、iOS HIG），本文件规定
**怎么扩**，不重新讨论要不要扩。

### 8.1 机制：`packages/ui/src/styles.css` 的 `hit-area-*` Tailwind `@utility`

不用 JS 计算"这个图标是 16px，还差 14px 才到 44px"这类数值（那正是 Track A 之前 9 个组件里
`ACTION_HEIGHT_PX`/`CLOSE_ICON_SIZE` 这类字面量的问题所在——它们复述了渲染尺寸，一旦视觉改了这个
字面量却忘了同步改，扩展量就会悄悄错掉，且 `pnpm lint:tokens` 抓不到"数字复述了别处已经声明过的
尺寸"这类问题）。改用纯 CSS：给宿主元素叠一个绝对定位的透明 `::before`，尺寸取
`max(100%, var(--size-touch-min))`——`100%` 由浏览器按宿主实际渲染尺寸解析，不需要 JS 知道任何
具体数字；已经 ≥44px 的维度上 `max()` 天然取 100%，等于不生效，因此这些工具类可以无条件叠加，不需
要先判断"这个尺寸够不够、要不要加类"。

四个工具类（`packages/ui/src/styles.css`）：

| 类名 | 效果 | 用在 |
|------|------|------|
| `hit-area-min` | 四周对称扩展 | 孤立、四周有富余空间的目标（`Notification`/`Input`/`TextArea` 的清除或关闭图标、`CartButton`、`Switch`、`SelectButtonOption`） |
| `hit-area-min-y` | 只纵向扩展，横向保持宿主自身宽度不变 | 横向贴边排列、横向扩展会与相邻目标重叠的场景（`Tabs` 的等分列、`SegmentedFilter` 的等宽分段、`NoticeBar` 的 CTA、`LocationBar` 的地址区域） |
| `hit-area-min-e` | 纵向对称扩展；横向只往右（末尾方向）扩，左缘钉死在宿主自身左缘、零扩展 | 宿主左边贴着另一个不能覆盖的边界（相邻可交互目标，或会裁切内容的祖先）——`NoticeBar` 关闭图标（左边是 CTA）、`Stepper` 的加号（左边是不可交互的数字格） |
| `hit-area-min-s` | 纵向对称扩展；横向只往左（起始方向）扩，右缘钉死 | 宿主右边贴着不能覆盖的边界——`Sheet` 关闭按钮（右边是会裁切的 `.ddmc-sheet-body` 边缘）、`Stepper` 的减号（右边是数字格） |

命名用物理方向的助记（"e"=末尾/右，"s"=起始/左），不用 CSS 逻辑属性名词——本仓库其它地方
（`paddingLeft`/`marginRight` 等）也一律用物理方向，保持一致（`global-constraints.md`
"命名：代码标识英文"的既有风格延伸）。

**这四个工具类都不设 `position`**，只在 `&::before` 选择器下写伪元素自己的样式。宿主必须已经是
`position: relative` 或 `position: absolute`（多数交互元素已经因为其它原因是 `relative`；本身就是
`absolute` 定位的场景——`Sheet` 关闭按钮、`TextArea` 清除按钮的右上角定位——不能再叠加
`relative`，会用哪个声明最终生效取决于级联顺序的方式覆盖掉必需的 `absolute`）。缺 `position` 的
宿主，迁移时顺手在 JSX 里加一个 `relative`（一个普通 Tailwind 类，不是本机制新增的概念）。

### 8.2 判定标准：不能再用 `getBoundingClientRect()`

`::before` 是绝对定位、脱离文档流的生成内容，不会撑大宿主自身的 border box——`getBoundingClientRect()`
量出来的仍然是宿主的可见尺寸，量不出探出去的伪元素热区。测试改用
`document.elementFromPoint(x, y)`：在"期望的命中盒"（对称/靠边扩展后算出的矩形）四角向内收 1px
取样 + 正中心，都必须命中目标元素本身或其后代；共享工具在 `packages/ui/test/touch-target.ts`
（`touchMinPx`/`symmetricHitBox`/`verticalOnlyHitBox`/`pinnedHitBox`/`expectHitBoxHits`/
`expectPointMisses`/`boxesOverlap`）。`touchMinPx()` 读取实际生效的 `--size-touch-min`
CSS 自定义属性，不在测试里重复写死 44。

### 8.3 相邻目标不重叠

"不重叠"约束的对象是**相邻的可交互目标**，不是任意视觉元素——热区探入一个没有 `onPress`/回调的
纯展示元素（如 `Stepper` 中间的数字格）不构成问题。两种处理方式：

- **有真实设计间距时**（如 `NoticeBar` CTA 与文案之间的 `space.8`、`Stepper`（`large`）减/加号与
  数字框之间的 `gap-3`）：如果对称扩展的量明显小于间距，或探入的是非交互元素且有安全余量，直接用
  `hit-area-min`/`hit-area-min-y`，不需要额外处理。
- **贴边/零间距时**（"分段控件"视觉——`Tabs`、`SegmentedFilter` 的等分列，`Stepper`（`small`）/
  `Stepper variant="shopping"` 的三段式布局）：只在没有相邻目标的方向扩展。等分列贴边排列的场景用
  `hit-area-min-y`（完全不横向扩展，因为任意一侧都可能贴着另一个 tab/分段）；"两个独立按钮中间夹一
  个非交互展示格"的场景用 `hit-area-min-e`/`hit-area-min-s`，让两个按钮各自只往外（远离对方）扩，
  永远不会在中间相遇——不依赖任何具体的像素间距数字，即使间距 token 以后调整也不会重新产生重叠，
  这一点比"读间距数值做算术"的写法更稳固。

对已知会长期贴近的两个可交互目标（`NoticeBar` 的 CTA 与关闭图标，两者之间只有 `space.8` 且关闭
图标扩展量本身就超过这个间距），同样用"钉死贴近的一侧、只往空旷的一侧扩"这条规则
（`hit-area-min-e`），不需要用 JS 读间距 token 做"扩到间距为止、剩下补到另一侧"这种不对称数学——
纯 CSS 的钉死规则完整覆盖了这个案例，全部 4 个"贴边/贴近"场景（`NoticeBar`、`Sheet`、
`Stepper`(small)、`Stepper variant="shopping"`）复用同一对 `hit-area-min-e`/`hit-area-min-s`。

### 8.4 裁切祖先（`overflow: hidden`）的处理

扩展出去的热区如果落在一个 `overflow: hidden` 祖先的裁切范围之外，会被整块裁掉——不是"视觉上不
可见但仍可点击"，是真的从命中测试里消失。已知的裁切祖先场景：`Sheet` 的 `.ddmc-sheet-body`
（`sheet.css`）在关闭按钮右侧只留 12px 就是裁切边界。处理方式是 8.3 的"钉死贴近裁切边界的一侧"
规则的另一种应用——把会被裁切的方向钉死为零扩展（`hit-area-min-s`：钉死右缘），全部扩展量转移到
没有裁切风险的一侧（左侧，标题栏内空间充裕）。这与"相邻目标不重叠"用的是同一套工具类、同一条
规则："钉死约束方向、扩展自由方向"不区分约束的来源是另一个可交互目标还是一个裁切边界。

尚未出现、但如果未来遇到"两侧都被裁切/都贴着别的目标，扩不出 44px"的情况（`hit-area-min-e`/
`hit-area-min-s`各自的扩展空间都不够）：这是一个真实的设计冲突（可用空间本来就不够放一个 44px
热区），需要具体案例具体判断（缩小相邻元素、调整布局、或接受一个小于 44px 但已尽量扩大的热区并在
`rules.md` 里写明理由），不是这套机制能单方面解决的。

### 8.5 什么时候不需要 `hit-area-*`：宿主自身就可以安全地变大

不是所有"小于 44px"的情况都要用透明伪元素叠加。如果宿主本身**没有实色背景/边框**、且它自身的盒子
可以在不影响周围布局的前提下直接变大（例如 `ImageViewer` 的关闭按钮——"图标+文字"的自然内容尺寸，
没有固定的父级高度约束它，`min-h-touch-min`——Tailwind 由 `--spacing-touch-min` 生成的常规
`min-height` 工具类——已经让按钮自身真实达到 44px），直接用真实的 `min-height`/`min-width`
更简单，不需要 `hit-area-*` 这类"视觉不变、只扩不可见热区"的技巧；这类场景的判断标准是"变大这件
事本身不会引入任何可见差异"，与是否使用伪元素无关。反过来，凡是宿主有实色背景/边框（`NoticeBar`
CTA 胶囊）、或宿主嵌在一个固定尺寸的父级布局里（图标类目标）——变大宿主自身的盒子就会是真实的视觉
变化，必须用 `hit-area-*`。

### 8.6 Cell 的值控件行：`<label>` 包裹而不是扩大命中盒（PARK-4）

`Cell` 的 `trailing="switch"`/`"select-button"` 行是另一类问题：控件本身（`Switch`/
`SelectButtonOption`）已经用 `hit-area-min` 达到 44×44，但整行远比控件大，用户会本能地想点标题
文字来切换开关。这不是"控件自身热区不够大"，不能用 `hit-area-*` 解决（那只扩大控件周围的不可见
范围，扩不到几十像素外的标题文字）。改用 HTML 原生的 `<label>` 语义：整行根元素是 `<label>`，
`Switch`/`SelectButtonOption` 内部的 `<button>` 是它包裹的唯一"labelable"元素——点击 `<label>`
范围内任意位置，浏览器原生把点击转发给这个控件，不需要 JS 转发。整行成为点击目标，控件仍是唯一
可聚焦元素，无障碍名称继续用显式 `aria-label={title}`（优先于"从 `<label>` 内容算名称"这条原生
规则，不会被行内其它文案稀释）。详见 `cell/rules.md`「决策：`switch`/`select-button` 整行包一层
`<label>`」。

## 9. `stable` 的定义（P3-R25，供参照）

`stable` 表示同时满足：

- (a) API 符合本文件的约定；
- (b) 视觉已经和设计稿对照过，并留有证据（此前的对照记录见历史报告）；
- (c) 示例覆盖了每个变体与每个状态；
- (d) 有点击与键盘测试。

token 的 `provisional` 标记是独立维度，单独治理，不影响组件的 `status`。

Track A 改完 API 后，任何已经是 `stable` 的组件都不会因为后续改动再次经历破坏性 API 变更——
Track A 自己已经按这份约定重新核对过全部当时标记为 `stable` 的组件（见 `fix-wave-report.md` 的
"Track A" 一节的对照表）。

## 10. 共享交互行为 hooks（Track C 产出，`packages/ui/src/behavior/`）

阶段 3 修复轮 Track C（`final-review.md` minor「重复的行为代码」、`fix-wave.md` Track C）收口了三份
各自独立实现、语义却相同的交互逻辑。新组件遇到下面这几类行为时，先看这三个 hook 能不能直接用，
不要重新手写一份：

- **`useRovingFocus`**（`behavior/roving-focus.ts`）：一组条目之间用方向键移动 DOM 焦点、越界回绕，
  可选跳过禁用项、可选 Home/End。`orientation` 三选一：`horizontal`（ArrowLeft/Right，默认）、
  `vertical`（ArrowUp/Down）、`both`（两组方向键都生效，不区分横竖，给没有方向概念的组件用，如
  `SelectButton`）。**这个 hook 只负责"移动到哪、把 DOM 焦点放过去"，不替调用方决定要不要连带提交
  （调用 `onChange`）**——移动是否等于选中，是"自动激活"（Tabs、SelectButton）与"手动激活"
  （TabBar、Menu）的分界线，这条边界必须留给每个组件自己的 `handleKeyDown` 决定，共享 hook 强行
  统一会破坏其中一类组件的既有行为（这正是 `fix-wave.md`「Before You Begin」点名要当心的例子）。
  消费方：`Tabs`、`TabBar`、`Menu`、`SelectButton`。
- **`useOverlayFocus`**（`behavior/overlay-focus.ts`）：浮层打开时把焦点移入（`getInitialFocus`
  返回目标元素；必要时用 `retryFrames` 重试，应对 antd 组件异步渲染内容的场景，如 antd Mask 的
  淡入 spring）、Tab/Shift+Tab 只在 `containerRef` 内的可聚焦元素间循环（焦点陷阱）、关闭或卸载时
  把焦点还给打开前聚焦的元素。不处理 Escape（见下）。消费方：`Dialog`、`Menu`、`ImageViewer`、
  `Sheet`。
- **`useEscape`**（`behavior/escape-stack.ts`）：`useEscape(visible, onEscape)`——`visible` 为真时
  把自己压进一个模块级的浮层栈，Escape 按下只触发**栈顶**（最后一个仍然可见）的浮层的回调，
  `visible` 变假或组件卸载时出栈。解决"多个浮层各自监听 `document` 的 `keydown`，一次 Escape 全部
  触发"的问题——两层浮层同时打开时应该只关最上面那层。消费方：`Dialog`、`Menu`、`ImageViewer`、
  `Sheet`。

三者都是纯 React hook（不含 antd-mobile、不含 CSS），从 `@ddmc-ds/ui` 主入口直接导出；`wrapIndex`/
`nextEnabledIndex`（`useRovingFocus` 背后的纯函数）继续可以从各消费组件自己的模块深路径导入（如
`tabs/Tabs.js`），供单测直接验证边界数学，但公开桶（`src/index.ts`）只从 `behavior/index.ts`
导出一次，避免同名导出在 `export *` 里互相冲突。

## 11. 共享层图渲染 primitive（Track C 产出，`packages/ui/src/layered-image.tsx`）

一组绝对定位、按 `inset` 叠放的纯装饰 `<img>`（如「底部导航」的分层图形，设计参考 Figma An7YbG0EWIpL2ha3r1Wd0B 3908:19561）
不止一个组件需要：`TabBar` 的 `iconAsset` 精确复刻资产、`LocationBar` 的福利中心装饰图形都是这个
模式。新组件如果也需要"按 Figma 图层原样叠放若干张静态图片"，用 `LayeredImage`（多层）或 `LayerImg`
（单层），不要重新写一遍同样的 `position:absolute` + `inset` + `alt=""` + `aria-hidden` 样板。
