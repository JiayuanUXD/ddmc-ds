// 类型级测试（Task 8 fix round 2，ruling P3-R17：typed token paths）：`TagTone.bg`/`border`/`text`
// 与 `TagProps.gradient` 现在分别是 `ColorTokenPath`/`GradientTokenPath`（`@ddmc-ds/tokens` 按
// `$type` 生成的字符串字面量联合，见 packages/tokens/scripts/build.ts 的 buildIndex），不再是裸
// `string`——错误类型（如把渐变路径传给 `tone.bg`）或不存在的路径应该在编译期（`pnpm typecheck`）
// 直接拒绝，不必等到运行时或 node 端 `isTokenOfKind`（fix round 1 #2）才发现。
//
// 不是运行时行为测试：真正的断言是 `typedTonePropsChecks` 函数体能否通过 `pnpm typecheck`，函数本身
// 从未被调用——做法与 `packages/blocks/test/block-context-types.test.ts` 一致（那个测试覆盖
// BlockContext.handler/emit 按 events 分发类型，这里覆盖 Tag 的 tone/gradient 按 $type 限定类型，
// 两者都是"契约/组件 API 的类型系统能不能拒绝错误输入"这类断言，只能靠 tsc 而不是 vitest 断言验证）。
import { describe, expect, it } from 'vitest'
import type { TagProps, TagTone } from '../src/tag/Tag.js'

function acceptTone(_tone: TagTone): void {}
function acceptProps(_props: TagProps): void {}

function typedTonePropsChecks(): void {
  // 正例：已登记、$type 匹配的真实设计变量路径应该编译通过——取自 tag.demos.tsx/promo-bar 的真实用法。
  acceptTone({ bg: 'promo-bar.discount-bg', text: 'color.text.inverse' })
  acceptProps({ gradient: 'promo-bar.surge-bg', tone: { border: 'promo-bar.surge-border', text: 'promo-bar.surge-text' }, children: '膨胀' })

  // 反例 1：tone.bg 传一个不存在的设计变量路径——ColorTokenPath 是真实颜色路径的字面量联合，
  // 编不出来的路径不是它的成员。
  // @ts-expect-error tone.bg 必须是已登记的颜色类设计变量路径，"not.a.real.path" 不存在
  acceptTone({ bg: 'not.a.real.path', text: 'color.text.inverse' })

  // 反例 2：tone.text 传一个真实存在、但 $type 是 gradient 不是 color 的路径。
  // @ts-expect-error tone.text 要求颜色类路径，"promo-bar.surge-bg" 是渐变类（$type: gradient）
  acceptTone({ text: 'promo-bar.surge-bg' })

  // 反例 3：顶层 gradient 传一个真实存在、但 $type 是 color 不是 gradient 的路径。
  // @ts-expect-error gradient 要求渐变类路径，"color.brand.default" 是颜色类（$type: color）
  acceptProps({ gradient: 'color.brand.default', children: '坏渐变' })
}

describe('TagTone/TagProps 的 tone/gradient 按 $type 限定设计变量路径（编译期断言，Task 8 fix round 2，P3-R17）', () => {
  it('typedTonePropsChecks 从未被调用；真正的断言是它的函数体能否通过 pnpm typecheck', () => {
    expect(typeof typedTonePropsChecks).toBe('function')
  })
})
