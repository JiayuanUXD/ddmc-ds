// 楼层与骨架定义接口（共享接口 C 的节点安全实现）。只导入 react（仅用 createElement 组装观测标记
// 外壳，不含 JSX 语法，因此本文件保持 .ts 后缀而不是 .tsx）、zod 类型与 @ddmc-ds/ui/contracts——
// 不导入 @ddmc-ds/ui、@ddmc-ds/biz 的主入口（那两个主入口间接引入 antd-mobile 与它的 CSS），
// 保证 `@ddmc-ds/blocks/contracts`（src/contracts.ts）能在纯 node/tsx 环境加载（阶段方案 P1-R5）。
import { createElement } from 'react'
import type { ReactNode } from 'react'
import type { ZodObject, ZodRawShape } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import type { Contract, ContractDef } from '@ddmc-ds/ui/contracts'

/** 楼层实例在页面里的运行时上下文，由页面引擎（Task 7）在渲染楼层时注入 */
export interface BlockContext {
  /** 楼层实例 id */
  id: string
  /** 触发一个楼层事件；页面配置里的 on.<event> 据此匹配（共享接口 D） */
  emit: (event: string, payload?: unknown) => void
}

export interface BlockDef<S extends ZodRawShape> extends Omit<ContractDef<S>, 'layer'> {
  /** 允许放入的页面插槽名，如 ['content']、['footer'] */
  slots: string[]
  render: (props: import('zod').infer<ZodObject<S>>, ctx: BlockContext) => ReactNode
}

/** 楼层契约：Contract 加上 slots，不含 render——`@ddmc-ds/blocks/contracts` 消费的形状 */
export type BlockContract<S extends ZodRawShape> = Contract<S> & { slots: string[] }
/** 完整楼层：契约 + render，结构上可当 BlockContract 使用（Block 是 BlockContract 的子类型） */
export type Block<S extends ZodRawShape> = BlockContract<S> & { render: BlockDef<S>['render'] }

/**
 * 只生成楼层契约（不含 render，也不做观测标记外包），供 defineBlock 与 `contracts.ts` 共用，
 * 避免"生成契约"这段逻辑两处各写一份。`<name>.contract.ts` 导出的定义数据在两个入口里各调用一次，
 * 属于预期的重复计算，不是重复维护数据本身（数据只在 `<name>.contract.ts` 里写一份）。
 */
export function defineBlockContract<S extends ZodRawShape>(def: Omit<BlockDef<S>, 'render'>): BlockContract<S> {
  const { slots, ...contractDef } = def
  const contract = defineContract({ ...contractDef, layer: 'block' })
  return { ...contract, slots }
}

/**
 * 定义一个完整楼层：内部调用 defineContract（layer 固定为 'block'），渲染时外包一层带
 * data-ddmc-block / data-ddmc-block-id / data-ddmc-version 观测标记的元素（阶段方案 P1-R8）。
 */
export function defineBlock<S extends ZodRawShape>(def: BlockDef<S>): Block<S> {
  const { render, ...rest } = def
  const contract = defineBlockContract(rest)
  const wrappedRender: Block<S>['render'] = (props, ctx) =>
    createElement(
      'div',
      { 'data-ddmc-block': contract.name, 'data-ddmc-block-id': ctx.id, 'data-ddmc-version': contract.version },
      render(props, ctx),
    )
  return { ...contract, render: wrappedRender }
}

export interface TemplateDef<S extends ZodRawShape> extends Omit<ContractDef<S>, 'layer' | 'events'> {
  /** 骨架提供的插槽名，如 secondary: ['content', 'footer']；sheet: ['content'] */
  slots: string[]
  render: (
    props: import('zod').infer<ZodObject<S>>,
    slots: Record<string, ReactNode>,
    ctx: { closeOverlay?: () => void },
  ) => ReactNode
}

/** 骨架契约：Contract 加上 slots，不含 render */
export type TemplateContract<S extends ZodRawShape> = Contract<S> & { slots: string[] }
/** 完整骨架：契约 + render */
export type Template<S extends ZodRawShape> = TemplateContract<S> & { render: TemplateDef<S>['render'] }

/** 只生成骨架契约（不含 render），供 defineTemplate 与 `contracts.ts` 共用，理由同 defineBlockContract */
export function defineTemplateContract<S extends ZodRawShape>(def: Omit<TemplateDef<S>, 'render'>): TemplateContract<S> {
  const { slots, ...contractDef } = def
  const contract = defineContract({ ...contractDef, layer: 'block' })
  return { ...contract, slots }
}

/**
 * 骨架命名（阶段方案 P1-R8）：契约名带 Template 后缀（如 SecondaryTemplate、SheetTemplate），
 * 避免与 ui 层同名组件（如 Sheet）在文档站路由/清单里撞名；data-ddmc-template 的取值与骨架注册表键
 * （secondary、sheet）用契约名去掉 Template 后缀、首字母小写机械推出，不再给 TemplateDef 加字段
 * （共享接口 C 的 TemplateDef 形状保持不变）。
 */
function templateKeyOf(contractName: string): string {
  const stripped = contractName.endsWith('Template') ? contractName.slice(0, -'Template'.length) : contractName
  return stripped.length > 0 ? stripped[0]!.toLowerCase() + stripped.slice(1) : stripped
}

/**
 * 定义一个完整骨架：内部调用 defineContract（layer 固定为 'block'，且不含 events），
 * 渲染时外包一层带 data-ddmc-template 观测标记的元素。
 */
export function defineTemplate<S extends ZodRawShape>(def: TemplateDef<S>): Template<S> {
  const { render, ...rest } = def
  const contract = defineTemplateContract(rest)
  const key = templateKeyOf(contract.name)
  const wrappedRender: Template<S>['render'] = (props, slots, ctx) =>
    createElement('div', { 'data-ddmc-template': key }, render(props, slots, ctx))
  return { ...contract, render: wrappedRender }
}

/** 供示例（demos）构造一个最简 BlockContext；emit 默认为空实现，交互测试可自行传入 spy 覆盖 */
export function demoBlockContext(id = 'demo'): BlockContext {
  return { id, emit: () => {} }
}
