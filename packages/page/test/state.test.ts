import { describe, expect, it } from 'vitest'
import { applyPatch, applyState } from '../src/state.js'
import type { PageConfig } from '../src/schema.js'

const config: PageConfig = {
  id: 'test-page',
  title: '测试页',
  dsVersion: '1.0.0',
  template: { type: 'secondary' },
  vars: { count: 0, flag: false },
  slots: { content: [{ id: 'a', type: 'Counter', props: { count: { $var: 'count' } } }] },
  overlays: { detail: { template: { type: 'sheet' }, slots: { content: [] } } },
  states: {
    empty: { label: '空态', vars: { count: 100 }, patch: { a: { count: 999 } }, overlay: 'detail' },
    noExtra: { label: '无额外变化' },
  },
}

describe('applyState：默认态（省略 stateName）', () => {
  it('vars 用页面初始值，patch 为空对象，没有打开的浮层', () => {
    const applied = applyState(config, undefined)
    expect(applied.vars).toEqual({ count: 0, flag: false })
    expect(applied.patch).toEqual({})
    expect(applied.overlay).toBeUndefined()
  })

  it('省略第二个参数等价于传 undefined', () => {
    expect(applyState(config)).toEqual(applyState(config, undefined))
  })
})

describe('applyState：命名状态', () => {
  it('vars 重置为「初始值 + 该状态的 vars」', () => {
    const applied = applyState(config, 'empty')
    expect(applied.vars).toEqual({ count: 100, flag: false })
  })

  it('patch 原样返回，供调用方按楼层 id 浅合并', () => {
    const applied = applyState(config, 'empty')
    expect(applied.patch).toEqual({ a: { count: 999 } })
  })

  it('overlay 取该状态声明的浮层名', () => {
    expect(applyState(config, 'empty').overlay).toBe('detail')
  })

  it('状态没有声明 vars/patch/overlay 时都给出安全默认值', () => {
    const applied = applyState(config, 'noExtra')
    expect(applied.vars).toEqual({ count: 0, flag: false })
    expect(applied.patch).toEqual({})
    expect(applied.overlay).toBeUndefined()
  })

  it('未声明的状态名抛出错误', () => {
    expect(() => applyState(config, 'doesNotExist')).toThrow(/未知状态/)
  })
})

describe('applyPatch：按楼层 id 浅合并', () => {
  it('patch 的键覆盖 props 里同名的键，其余 props 保留', () => {
    expect(applyPatch({ count: 1, label: '标签' }, { count: 2 })).toEqual({ count: 2, label: '标签' })
  })

  it('没有 patch 时原样返回 props', () => {
    expect(applyPatch({ count: 1 }, undefined)).toEqual({ count: 1 })
  })

  it('props 也没有时返回空对象', () => {
    expect(applyPatch(undefined, undefined)).toEqual({})
  })

  it('浅合并：patch 里的对象值整体替换，不会递归合并子字段', () => {
    expect(applyPatch({ nested: { a: 1, b: 2 } }, { nested: { a: 9 } })).toEqual({ nested: { a: 9 } })
  })
})

describe('配置默认命名状态',()=>{
 it('不指定状态时应用默认命名状态的变量和楼层覆盖',()=>{expect(applyState({...config,defaultState:'empty'})).toEqual(applyState(config,'empty'))})
 it('显式选择其他状态时覆盖默认选择',()=>{expect(applyState({...config,defaultState:'empty'},'noExtra')).toEqual(applyState(config,'noExtra'))})
})
