// 类型层检查（阶段 3 修复轮 Track A，CONVENTIONS.md §1）：对本包每一个契约的每一个回调，组件真实
// TS props 里该回调的参数类型必须恰好等于 `z.infer<payload>`（payload 缺席时是无参数）。这份文件
// 不含任何运行时代码、不会被 Vitest 收集（文件名不匹配 `test/**/*.test.{ts,tsx}`），只依赖
// `pnpm -r run typecheck`（`tsc -p packages/ui/tsconfig.json`，`include` 覆盖整个 `test/` 目录）
// 在编译期发现契约与实现"说的不是同一件事"——这正是 final-review.md I1 的核心问题：契约要么没声明
// payload、实现却传参，要么声明的 payload 与实现实际调用方式不一致（Stepper/QuantityControl 曾经
// 声明 `{value}` 对象、却用 `onChange(value)` 位置参数调用）。
//
// 用法：每个断言 `type _X = Expect<Equal<CallbackParams<XxxProps['onXxx']>, ExpectedTuple>>`——
// 一旦左右两边不一致，`Expect<false>` 在这一行本身就是编译错误（"Type 'false' does not satisfy the
// constraint 'true'"），错误信息里的类型别名名字（如 `_TabsOnChange`）直接指出是哪个组件的哪个回调
// 出了问题，不需要额外的运行时断言库。
import type { z } from 'zod'
import type { ButtonProps } from '../src/button/Button.js'
import type { CartButtonProps } from '../src/cart-button/CartButton.js'
import type { CellProps } from '../src/cell/Cell.js'
import { cellOnSwitchChangePayload } from '../src/cell/cell.contract.js'
import type { DialogProps } from '../src/dialog/Dialog.js'
import { dialogOnSelectPayload } from '../src/dialog/dialog.contract.js'
import type { ImageViewerProps } from '../src/image-viewer/ImageViewer.js'
import { imageViewerOnIndexChangePayload } from '../src/image-viewer/image-viewer.contract.js'
import type { InfiniteScrollProps } from '../src/infinite-scroll/InfiniteScroll.js'
import type { InputProps } from '../src/input/Input.js'
import { inputOnChangePayload } from '../src/input/input.contract.js'
import type { LocationBarProps } from '../src/location-bar/LocationBar.js'
import type { MenuProps } from '../src/menu/Menu.js'
import { menuOnSelectPayload } from '../src/menu/menu.contract.js'
import type { NavBarProps } from '../src/nav-bar/NavBar.js'
import type { NoticeBarProps } from '../src/notice-bar/NoticeBar.js'
import type { NotificationProps } from '../src/notification/Notification.js'
import type { OptionalPressableProps, PressableProps } from '../src/pressable/Pressable.js'
import type { QuantityControlProps } from '../src/quantity-control/QuantityControl.js'
import { quantityControlOnChangePayload } from '../src/quantity-control/quantity-control.contract.js'
import { segmentedFilterValueSchema } from '../src/segmented-filter/segmented-filter.contract.js'
import type { SegmentedFilterProps } from '../src/segmented-filter/SegmentedFilter.js'
import { selectButtonOnChangePayload } from '../src/select-button/select-button.contract.js'
import type { SelectButtonProps } from '../src/select-button/SelectButton.js'
import type { SheetProps } from '../src/sheet/Sheet.js'
import type { StepperProps } from '../src/stepper/Stepper.js'
import { stepperOnChangePayload } from '../src/stepper/stepper.contract.js'
import type { SwiperProps } from '../src/swiper/Swiper.js'
import { swiperOnIndexChangePayload } from '../src/swiper/swiper.contract.js'
import type { SwitchProps } from '../src/switch/Switch.js'
import { switchOnChangePayload } from '../src/switch/switch.contract.js'
import type { TabBarProps } from '../src/tab-bar/TabBar.js'
import { tabBarOnChangePayload } from '../src/tab-bar/tab-bar.contract.js'
import type { TabsProps } from '../src/tabs/Tabs.js'
import { tabsOnChangePayload } from '../src/tabs/tabs.contract.js'
import type { TextAreaProps } from '../src/text-area/TextArea.js'
import { textAreaOnChangePayload } from '../src/text-area/text-area.contract.js'
import type { ToastProps } from '../src/toast/Toast.js'

/** 精确类型相等（不是双向 `extends`，那样对 `unknown`/`any`/联合类型会给假阳性）：标准的
 * "被检查类型分别代入一个只有它自己知道的探针函数类型"技巧，两个探针函数类型互相 `extends`
 * 才算真正相等。 */
type Equal<A, B> = (<T>() => T extends A ? 1 : 0) extends <T>() => T extends B ? 1 : 0 ? true : false
/** 断言必须为 `true`；为 `false` 时这一行本身编译报错，错误信息里的类型别名名字指出是哪一条断言。 */
type Expect<T extends true> = T
/** 回调参数元组：剥掉可选回调的 `undefined`（`Parameters` 要求参数是函数类型，`Fn | undefined`
 * 不满足这个约束）。没有回调参数时结果是 `[]`。`Fn` 显式约束成"函数或 undefined"（而不是完全不约束），
 * 否则 `NonNullable<Fn>` 在 `Fn` 没有约束时无法向 TS 证明恒满足 `Parameters` 自己的约束，会在这个
 * 类型别名的定义处（而不是具体用到它的地方）报一次编译错误。 */
type CallbackParams<Fn extends ((...args: never[]) => unknown) | undefined> = Parameters<NonNullable<Fn>>

// ---- Tabs ----
type _TabsOnChange = Expect<Equal<CallbackParams<TabsProps['onChange']>, [z.infer<typeof tabsOnChangePayload>]>>

// ---- TabBar ----
type _TabBarOnChange = Expect<Equal<CallbackParams<TabBarProps['onChange']>, [z.infer<typeof tabBarOnChangePayload>]>>

// ---- Menu ----
type _MenuOnSelect = Expect<Equal<CallbackParams<MenuProps['onSelect']>, [z.infer<typeof menuOnSelectPayload>]>>
type _MenuOnClose = Expect<Equal<CallbackParams<MenuProps['onClose']>, []>>

// ---- Dialog ----
type _DialogOnClose = Expect<Equal<CallbackParams<DialogProps['onClose']>, []>>
type _DialogOnSelect = Expect<Equal<CallbackParams<DialogProps['onSelect']>, [z.infer<typeof dialogOnSelectPayload>]>>

// ---- Switch ----
type _SwitchOnChange = Expect<Equal<CallbackParams<SwitchProps['onChange']>, [z.infer<typeof switchOnChangePayload>]>>

// ---- Cell ----
type _CellOnButtonPress = Expect<Equal<CallbackParams<CellProps['onButtonPress']>, []>>
type _CellOnSwitchChange = Expect<Equal<CallbackParams<CellProps['onSwitchChange']>, [z.infer<typeof cellOnSwitchChangePayload>]>>
type _CellOnRadioPress = Expect<Equal<CallbackParams<CellProps['onRadioPress']>, []>>
type _CellOnPress = Expect<Equal<CallbackParams<CellProps['onPress']>, []>>

// ---- Input ----
type _InputOnChange = Expect<Equal<CallbackParams<InputProps['onChange']>, [z.infer<typeof inputOnChangePayload>]>>

// ---- TextArea ----
type _TextAreaOnChange = Expect<Equal<CallbackParams<TextAreaProps['onChange']>, [z.infer<typeof textAreaOnChangePayload>]>>

// ---- Swiper ----
type _SwiperOnIndexChange = Expect<Equal<CallbackParams<SwiperProps['onIndexChange']>, [z.infer<typeof swiperOnIndexChangePayload>]>>

// ---- ImageViewer ----
type _ImageViewerOnIndexChange = Expect<Equal<CallbackParams<ImageViewerProps['onIndexChange']>, [z.infer<typeof imageViewerOnIndexChangePayload>]>>
type _ImageViewerOnClose = Expect<Equal<CallbackParams<ImageViewerProps['onClose']>, []>>

// ---- Stepper ----
type _StepperOnChange = Expect<Equal<CallbackParams<StepperProps['onChange']>, [z.infer<typeof stepperOnChangePayload>]>>

// ---- QuantityControl ----
type _QuantityControlOnChange = Expect<Equal<CallbackParams<QuantityControlProps['onChange']>, [z.infer<typeof quantityControlOnChangePayload>]>>

// ---- SelectButton ----
type _SelectButtonOnChange = Expect<Equal<CallbackParams<SelectButtonProps['onChange']>, [z.infer<typeof selectButtonOnChangePayload>]>>

// ---- SegmentedFilter ----
type _SegmentedFilterOnChange = Expect<Equal<CallbackParams<SegmentedFilterProps['onChange']>, [z.infer<typeof segmentedFilterValueSchema>]>>

// ---- Button ----
type _ButtonOnPress = Expect<Equal<CallbackParams<ButtonProps['onPress']>, []>>

// ---- CartButton ----
type _CartButtonOnPress = Expect<Equal<CallbackParams<CartButtonProps['onPress']>, []>>

// ---- LocationBar ----
type _LocationBarOnAddressPress = Expect<Equal<CallbackParams<LocationBarProps['onAddressPress']>, []>>
type _LocationBarOnMessagePress = Expect<Equal<CallbackParams<LocationBarProps['onMessagePress']>, []>>

// ---- NavBar ----
type _NavBarOnBack = Expect<Equal<CallbackParams<NavBarProps['onBack']>, []>>
type _NavBarOnRightTextPress = Expect<Equal<CallbackParams<NavBarProps['onRightTextPress']>, []>>
type _NavBarOnCartPress = Expect<Equal<CallbackParams<NavBarProps['onCartPress']>, []>>
type _NavBarOnSharePress = Expect<Equal<CallbackParams<NavBarProps['onSharePress']>, []>>

// ---- NoticeBar ----
type _NoticeBarOnActionPress = Expect<Equal<CallbackParams<NoticeBarProps['onActionPress']>, []>>
type _NoticeBarOnClose = Expect<Equal<CallbackParams<NoticeBarProps['onClose']>, []>>

// ---- Notification ----
type _NotificationOnClose = Expect<Equal<CallbackParams<NotificationProps['onClose']>, []>>

// ---- Pressable / OptionalPressable ----
type _PressableOnPress = Expect<Equal<CallbackParams<PressableProps['onPress']>, []>>
type _OptionalPressableOnPress = Expect<Equal<CallbackParams<OptionalPressableProps['onPress']>, []>>

// ---- Sheet ----
type _SheetOnClose = Expect<Equal<CallbackParams<SheetProps['onClose']>, []>>

// ---- Toast ----
type _ToastOnClose = Expect<Equal<CallbackParams<ToastProps['onClose']>, []>>

// ---- InfiniteScroll ----
// `loadMore` 不是 `onXxx` 回调，是一个"加载下一批数据"的命令式动作（返回 Promise，antd-mobile
// 的 InfiniteScroll 需要靠它的 resolve 时机判断这一批数据是否加载完成），语义上更接近数据获取
// 函数而不是"事件通知"，因此不落进 CONVENTIONS.md §1/§2 的回调载荷/命名约定（该文件已注明这类
// 命名例外），这里不做 payload 形状断言。
type _InfiniteScrollLoadMoreIsFunction = Expect<Equal<InfiniteScrollProps['loadMore'] extends () => Promise<void> ? true : false, true>>

// 接手 T13：NavBar 右侧客服图标（订单详情帧 25708:176044）——回调没有载荷
type _NavBarOnServicePress = Expect<Equal<CallbackParams<NavBarProps['onServicePress']>, []>>
