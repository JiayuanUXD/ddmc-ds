// 类型层检查（阶段 3 修复轮 Track A，CONVENTIONS.md §1/§2）：同 packages/ui/test/callback-signatures.types.ts
// 的模式，覆盖本包每一个契约的每一个回调。不含运行时代码，不会被 Vitest 收集，靠
// `pnpm -r run typecheck`（`tsc -p packages/biz/tsconfig.json`）在编译期发现契约与实现不一致。
//
// 阶段 4–5 修复波 Track 3（I2）：原来只覆盖阶段 1 的 3 个组件（AddToCartBar/CouponCard/MindBelt），
// 阶段 4/5 新增的 10 个业务组件的回调一个都没进这道守卫——契约与实现的签名漂移因此没有任何东西
// 拦得住。现在按下表的"契约声明的载荷"逐条断言组件 props 里同名回调的参数元组：
//   无 payload  → `[]`（不能有参数）
//   有 payload  → 恰好一个对象（不能是裸值、不能多参数）
import type { AddToCartBarProps } from '../src/add-to-cart-bar/AddToCartBar.js'
import type { CouponCardProps } from '../src/coupon-card/CouponCard.js'
import type { MindBeltProps } from '../src/mind-belt/MindBelt.js'
import type { IngredientBadgeProps } from '../src/ingredient-badge/IngredientBadge.js'
import type { MemberBadgeProps } from '../src/member-badge/MemberBadge.js'
import type { DividerTitleProps } from '../src/divider-title/DividerTitle.js'
import type { ModuleTitleProps } from '../src/module-title/ModuleTitle.js'
import type { ProductCardProps } from '../src/product-card/ProductCard.js'
import type { SearchBarProps } from '../src/search-bar/SearchBar.js'
import type { IconGridProps } from '../src/icon-grid/IconGrid.js'
import type { TodayFrenzyProps } from '../src/today-frenzy/TodayFrenzy.js'
import type { DingdongFeaturesProps } from '../src/dingdong-features/DingdongFeatures.js'

type Equal<A, B> = (<T>() => T extends A ? 1 : 0) extends <T>() => T extends B ? 1 : 0 ? true : false
type Expect<T extends true> = T
type CallbackParams<Fn extends ((...args: never[]) => unknown) | undefined> = Parameters<NonNullable<Fn>>

// ---- AddToCartBar ----（4 个回调均无 payload；接手 T4 按 CONVENTIONS §2 改名，旧名字的反例在文件末尾）
type _AddToCartBarOnPress = Expect<Equal<CallbackParams<AddToCartBarProps['onPress']>, []>>
type _AddToCartBarOnCartPress = Expect<Equal<CallbackParams<AddToCartBarProps['onCartPress']>, []>>
type _AddToCartBarOnFavoritePress = Expect<Equal<CallbackParams<AddToCartBarProps['onFavoritePress']>, []>>
type _AddToCartBarOnAssistantPress = Expect<Equal<CallbackParams<AddToCartBarProps['onAssistantPress']>, []>>

// ---- CouponCard ----
type _CouponCardOnButtonPress = Expect<Equal<CallbackParams<CouponCardProps['onButtonPress']>, []>>
type _CouponCardOnScopePress = Expect<Equal<CallbackParams<CouponCardProps['onScopePress']>, []>>

// ---- MindBelt ----
type _MindBeltOnPress = Expect<Equal<CallbackParams<MindBeltProps['onPress']>, []>>

// ---- IngredientBadge / MemberBadge ----
type _IngredientBadgeOnPress = Expect<Equal<CallbackParams<IngredientBadgeProps['onPress']>, []>>
type _MemberBadgeOnPress = Expect<Equal<CallbackParams<MemberBadgeProps['onPress']>, []>>

// ---- DividerTitle / ModuleTitle（I2：实现里有 onPress、契约原来没登记） ----
type _DividerTitleOnPress = Expect<Equal<CallbackParams<DividerTitleProps['onPress']>, [{ text: string }]>>
type _ModuleTitleOnPress = Expect<Equal<CallbackParams<ModuleTitleProps['onPress']>, [{ variant: 'today-frenzy' }]>>

// ---- ProductCard ----
type _ProductCardOnPress = Expect<Equal<CallbackParams<ProductCardProps['onPress']>, [{ title: string; price: string }]>>
type _ProductCardOnCartPress = Expect<Equal<CallbackParams<ProductCardProps['onCartPress']>, [{ title: string; price: string }]>>

// ---- SearchBar ----
type _SearchBarOnSearch = Expect<Equal<CallbackParams<SearchBarProps['onSearch']>, [{ keyword: string }]>>
type _SearchBarOnScanPress = Expect<Equal<CallbackParams<SearchBarProps['onScanPress']>, []>>
type _SearchBarOnAiPress = Expect<Equal<CallbackParams<SearchBarProps['onAiPress']>, []>>

// ---- IconGrid ----
type _IconGridOnSelect = Expect<Equal<CallbackParams<IconGridProps['onSelect']>, [{ key: string }]>>

// ---- TodayFrenzy ----
type _TodayFrenzyOnMorePress = Expect<Equal<CallbackParams<TodayFrenzyProps['onMorePress']>, []>>
type _TodayFrenzyOnFlipPress = Expect<Equal<CallbackParams<TodayFrenzyProps['onFlipPress']>, []>>
type _TodayFrenzyOnSelect = Expect<Equal<CallbackParams<TodayFrenzyProps['onSelect']>, [{ key: string }]>>

// ---- DingdongFeatures ----
type _DingdongFeaturesOnActivityPress = Expect<Equal<CallbackParams<DingdongFeaturesProps['onActivityPress']>, []>>
type _DingdongFeaturesOnSelect = Expect<Equal<CallbackParams<DingdongFeaturesProps['onSelect']>, [{ key: string }]>>

// Price / ProductInfoList 没有回调（对应 contract 无 callbacks 字段），无需断言。

// 接手 T4：AddToCartBar 原来的回调名 onAdd/onCart/onFavorite/onAssistant 已不存在（放在文件末尾，不挪动上面各断言的行号，
// 各 rules.md「组件状态」段按行号引用它们）
// @ts-expect-error 旧名字 onAdd 已改为 onPress
type _AddToCartBarNoOnAdd = AddToCartBarProps['onAdd']
// @ts-expect-error 旧名字 onCart 已改为 onCartPress
type _AddToCartBarNoOnCart = AddToCartBarProps['onCart']

// 上面的 `type _Xxx` 断言全部未使用，TypeScript 默认不会因为"未使用的类型别名"报错；这里保留一个
// 空的导出对象，避免某些 lint/构建把它们当成死代码整段摇掉（类型断言本身在类型检查阶段已经生效，
// 摇不摇掉都不影响这道守卫的作用）。
export {}
