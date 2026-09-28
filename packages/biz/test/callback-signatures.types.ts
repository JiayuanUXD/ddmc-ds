// 类型层检查（阶段 3 修复轮 Track A，CONVENTIONS.md §1）：同 packages/ui/test/callback-signatures.types.ts
// 的模式，覆盖本包每一个契约的每一个回调。不含运行时代码，不会被 Vitest 收集，靠
// `pnpm -r run typecheck`（`tsc -p packages/biz/tsconfig.json`）在编译期发现契约与实现不一致。
import type { AddToCartBarProps } from '../src/add-to-cart-bar/AddToCartBar.js'
import type { CouponCardProps } from '../src/coupon-card/CouponCard.js'
import type { MindBeltProps } from '../src/mind-belt/MindBelt.js'

type Equal<A, B> = (<T>() => T extends A ? 1 : 0) extends <T>() => T extends B ? 1 : 0 ? true : false
type Expect<T extends true> = T
type CallbackParams<Fn extends ((...args: never[]) => unknown) | undefined> = Parameters<NonNullable<Fn>>

// ---- AddToCartBar ----（4 个回调均无 payload，见 add-to-cart-bar.contract.ts）
type _AddToCartBarOnAdd = Expect<Equal<CallbackParams<AddToCartBarProps['onAdd']>, []>>
type _AddToCartBarOnCart = Expect<Equal<CallbackParams<AddToCartBarProps['onCart']>, []>>
type _AddToCartBarOnFavorite = Expect<Equal<CallbackParams<AddToCartBarProps['onFavorite']>, []>>
type _AddToCartBarOnAssistant = Expect<Equal<CallbackParams<AddToCartBarProps['onAssistant']>, []>>

// ---- CouponCard ----
type _CouponCardOnButtonPress = Expect<Equal<CallbackParams<CouponCardProps['onButtonPress']>, []>>
type _CouponCardOnScopePress = Expect<Equal<CallbackParams<CouponCardProps['onScopePress']>, []>>

// ---- MindBelt ----
type _MindBeltOnPress = Expect<Equal<CallbackParams<MindBeltProps['onPress']>, []>>

// Price 没有回调（price.contract.ts 无 callbacks 字段），无需断言。
