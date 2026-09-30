import type { ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DeviceProvider } from '@ddmc-ds/ui'
import type { ContractState, ContractVariant } from '@ddmc-ds/ui/contracts'
import * as biz from '../src/index.js'
import { contracts } from '../src/contracts.js'

// 复验收次要-5：与楼层同构的「契约推导」守卫——每个 biz 契约的每个变体，不传任何回调时不许渲染可用按钮（P1-R11）。
// 楼层那道守卫在 packages/blocks/test/blocks.test.tsx（「楼层：事件全部未绑定时不渲染任何可交互控件」）；biz 原来只有
// components.test.tsx 里对 AddToCartBar/CouponCard 等手写的几条，新组件不会自动进来。
// 判定与楼层那道相同：不算「假按钮」的只有 tab、radio、原生 disabled，以及值控件（Stepper/QuantityControl）
// 带「减少/增加…数量」无障碍名称的加减号（CONVENTIONS §3、§4）；另外把手写 role="button" 的非 button 元素也算进来。
const isValueControl = (tag: string) => /aria-label="(减少|增加)[^"]*数量"/.test(tag)

/** 契约的变体；没有变体只有状态的契约，对状态做同样的循环（状态的 props 可选，不写就是空 props） */
function casesOf(contract: (typeof contracts)[number]): Array<ContractVariant | ContractState> {
  const variants = contract.variants ?? []
  return variants.length > 0 ? variants : (contract.states ?? [])
}

describe('业务组件：不传回调时不渲染可交互控件（契约推导，全部变体）', () => {
  it('每个 biz 契约都至少有一个变体或状态（否则守卫对它空转）', () => {
    expect(contracts.filter((c) => casesOf(c).length === 0).map((c) => c.name)).toEqual([])
  })

  for (const contract of contracts) {
    const Component = (biz as unknown as Record<string, ComponentType<Record<string, unknown>>>)[contract.name]
    for (const variant of casesOf(contract)) {
      it(`${contract.name}／${variant.name}`, () => {
        expect(Component, `${contract.name} 没有同名导出`).toBeTruthy()
        const html = renderToStaticMarkup(
          <DeviceProvider>
            <Component {...(variant.props ?? {})} />
          </DeviceProvider>,
        )
        const buttons = (html.match(/<button[^>]*>/g) ?? []).filter(
          (tag) => !tag.includes('role="tab"') && !tag.includes('role="radio"') && !tag.includes('disabled') && !isValueControl(tag),
        )
        const fakeButtons = html.match(/<(?!button)[a-z]+[^>]*role="button"[^>]*>/g) ?? []
        expect([...buttons, ...fakeButtons]).toEqual([])
      })
    }
  }
})
