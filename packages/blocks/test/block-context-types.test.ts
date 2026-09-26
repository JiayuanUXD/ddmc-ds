// 类型级测试（阶段 3 任务 2 裁决 2）：`ctx.handler(event)`/`ctx.emit(event, payload)` 的类型由楼层
// 契约的 `events` 推导——不是运行时行为测试，真正的断言是 `typedHandlerChecks` 函数体能否通过
// `pnpm typecheck`（tsc 编译期），`typedHandlerChecks` 本身从未被调用（下面 `it()` 只做运行时占位，
// 做法与 `packages/page/test/registry-assignability.test.ts` 一致）。
//
// 直接用三个真实楼层契约（`@ddmc-ds/blocks/contracts`，node 安全入口，不含 antd-mobile）覆盖裁决 2
// 列出的三个场景：CouponList 的 `claim`（有 payload `{ couponId: string }`）覆盖"payload 字段写错"，
// ProductGallery 的 `careGuidePress`（无 payload）覆盖"无 payload 事件传了参数"，PriceEstimate（完全
// 没有声明 `events`）覆盖"事件名不存在"的极端情况——一个事件都没有时，任何事件名都应该编译不过。
import { describe, expect, expectTypeOf, it } from 'vitest'
import { couponListContract, priceEstimateContract, productGalleryContract } from '../src/contracts.js'
import type { BlockContext } from '../src/define.js'

type CouponListEvents = NonNullable<(typeof couponListContract)['events']>
type ProductGalleryEvents = NonNullable<(typeof productGalleryContract)['events']>
type PriceEstimateEvents = NonNullable<(typeof priceEstimateContract)['events']>

function typedHandlerChecks(
  couponCtx: BlockContext<CouponListEvents>,
  galleryCtx: BlockContext<ProductGalleryEvents>,
  estimateCtx: BlockContext<PriceEstimateEvents>,
): void {
  // 正例：有 payload 的事件（claim 的 payload 是 { couponId: string }）——handler 的参数类型精确
  // 等于 payload 的 z.infer，不是 unknown/any。
  const claim = couponCtx.handler('claim')
  expectTypeOf(claim).toEqualTypeOf<((payload: { couponId: string }) => void) | undefined>()
  claim?.({ couponId: 'coupon-1' })

  // 正例：没有 payload 的事件（careGuidePress）——handler 是零参数函数，不是 (payload?: unknown) => void。
  const careGuidePress = galleryCtx.handler('careGuidePress')
  expectTypeOf(careGuidePress).toEqualTypeOf<(() => void) | undefined>()
  careGuidePress?.()

  // 反例 1：事件名不存在——PriceEstimate 完全没有声明 events，任何事件名都不合法。
  // @ts-expect-error PriceEstimate 没有声明任何事件，handler 不接受任何事件名
  estimateCtx.handler('anything')

  // 反例 2：payload 字段写错——claim 的 payload 只有 couponId，没有 wrongField。
  // @ts-expect-error claim 的 payload 是 { couponId: string }，没有 wrongField 这个字段
  claim?.({ wrongField: 'x' })

  // 反例 3：没有 payload 的事件被传了参数——careGuidePress 应该是零参数函数。
  // @ts-expect-error careGuidePress 没有 payload，不能传参数
  careGuidePress?.('unexpected')
}

describe('BlockContext 按楼层契约的 events 分发 handler/emit 类型（编译期断言，阶段 3 任务 2 裁决 2）', () => {
  it('typedHandlerChecks 从未被调用；真正的断言是它的函数体能否通过 pnpm typecheck', () => {
    // 运行时什么都不做——三处 @ts-expect-error（事件名不存在、payload 字段写错、无 payload 事件传
    // 参数）要求"这一行确实无法通过类型检查"，两处 expectTypeOf 要求 handler 的返回类型精确等于
    // payload 的 z.infer（有 payload）或零参数函数（无 payload），不是放宽成 unknown/any。
    expect(typeof typedHandlerChecks).toBe('function')
  })
})
