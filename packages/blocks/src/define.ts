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
  /**
   * 只在页面配置给这个事件绑定了动作（`on[event]` 非空）时才返回一个回调，否则返回 `undefined`
   * （final-fix D4，阶段方案 P1-R11："不允许出现看起来能点、其实是空操作的可聚焦控件"）。楼层不再
   * 无条件地传 `() => ctx.emit('xxx')` 给底层控件——那样即使页面完全没绑定这个事件，控件也会渲染成
   * 一个按下去什么都不会发生的真按钮。改为 `const press = ctx.handler('press')`，再把 `press`
   * （可能是 `undefined`）交给 `OptionalPressable`/`Button` 这类"回调缺席时渲染不可交互元素"的组件；
   * 需要携带载荷时按 `press && (() => press(payload))` 包一层。
   */
  handler: (event: string) => ((payload?: unknown) => void) | undefined
}

export interface BlockDef<S extends ZodRawShape> extends Omit<ContractDef<S>, 'layer'> {
  /** 允许放入的页面插槽名，如 ['content']、['footer'] */
  slots: string[]
  render: (props: import('zod').infer<ZodObject<S>>, ctx: BlockContext) => ReactNode
}

/** 楼层契约：Contract 加上 slots，不含 render——`@ddmc-ds/blocks/contracts` 消费的形状 */
export type BlockContract<S extends ZodRawShape> = Contract<S> & { slots: string[] }
/**
 * 完整楼层：契约 + render，结构上可当 BlockContract 使用（Block 是 BlockContract 的子类型）。
 *
 * `render` 特意用方法简写语法（`render(...): ReactNode`），不是属性箭头函数类型
 * （`render: (...) => ReactNode`）：TypeScript 在 `strictFunctionTypes` 下只对"属性"形式的函数类型
 * 做参数逆变检查，方法简写形式按历史惯例走双变检查。页面引擎（Task 7）的 `Registry.blocks` 需要
 * 把一堆具体 props 形状互不相同的楼层（`Block<{count:...}>`、`Block<{title:...}>` ……）放进同一个
 * `Record<string, Block<any>>`；用属性箭头函数类型时，`Block<any>` 的 `render` 参数被 zod 的
 * `ZodObject<any>` 具体化成 `Record<string, unknown>`，逆变检查会拒绝任何具体形状的 `Block<S>`
 * （阶段方案 fix round 1 #3；`packages/page/src/registry.ts` 原来为此加了 `toAnyBlock`/
 * `toAnyTemplate` 两个逐项转换的辅助函数，方法简写从根上解决后就不需要了）。方法简写下的双变检查
 * 理论上不如逆变检查"安全"，但这里的 `any` 只用于注册表这一层集合类型，实际调用 `render` 时
 * 传入的 props 总是先经过这个楼层自己的 `props` 契约解析（`PageView` 渲染前一定会 `safeParse`），
 * 不会真的把不匹配的 props 传进去。
 */
export type Block<S extends ZodRawShape> = BlockContract<S> & {
  render(props: import('zod').infer<ZodObject<S>>, ctx: BlockContext): ReactNode
}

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

/**
 * 骨架的观测标记：`defineTemplate` 算好后通过 `ctx.markers` 交给骨架自己的 `render`，
 * 由骨架 spread 到"真正渲染出骨架可见内容"的那个根节点上——不是由 `defineTemplate` 外包一层
 * `<div>`。外包一层对 `secondary` 这类骨架（自己的返回值就是最外层元素）没问题，但对 `sheet`
 * 这类内部用 `Popup`/`createPortal` 把内容传送到设备容器的骨架，会产生一个零尺寸的空壳
 * `<div data-ddmc-template="sheet"></div>`，真正可见的面板在 DOM 别处，选择器完全找不到有意义
 * 的内容（阶段方案 P1 fix round 1 #1）。
 */
export interface TemplateMarkers {
  'data-ddmc-template': string
  'data-ddmc-version': string
}

export interface TemplateDef<S extends ZodRawShape> extends Omit<ContractDef<S>, 'layer' | 'events'> {
  /** 骨架提供的插槽名，如 secondary: ['content', 'footer']；sheet: ['content'] */
  slots: string[]
  /**
   * `ctx.markers` 由 `defineTemplate` 注入，骨架作者必须把它 spread 到自己渲染出的、真正包含
   * 可见内容的那个根节点上（有的骨架直接返回一个 div，spread 在那个 div 上；有的骨架包一层会
   * portal 的 ui 组件，需要那个组件本身支持转发 data-* 属性，spread 给它）。
   */
  render: (
    props: import('zod').infer<ZodObject<S>>,
    slots: Record<string, ReactNode>,
    ctx: { closeOverlay?: () => void; markers: TemplateMarkers },
  ) => ReactNode
}

/** 骨架契约：Contract 加上 slots，不含 render */
export type TemplateContract<S extends ZodRawShape> = Contract<S> & { slots: string[] }
/**
 * 完整骨架：契约 + render。对外（页面引擎、demos、测试）的 `render` 签名比 `TemplateDef` 少一个
 * `markers`——那是 `defineTemplate` 内部算好、注入给骨架自己 render 用的，外部调用方不需要
 * （也不应该）自己构造它。
 *
 * `render` 同样用方法简写语法，理由与 `Block` 一致（见上方注释）：`Registry.templates` 也是
 * `Record<string, Template<any>>`，需要放进一堆具体 props 形状互不相同的骨架。
 */
export type Template<S extends ZodRawShape> = TemplateContract<S> & {
  render(props: import('zod').infer<ZodObject<S>>, slots: Record<string, ReactNode>, ctx: { closeOverlay?: () => void }): ReactNode
}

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
 * 定义一个完整骨架：内部调用 defineContract（layer 固定为 'block'，且不含 events）。
 * 不外包任何元素——把 `data-ddmc-template`/`data-ddmc-version` 通过 `ctx.markers` 交给骨架自己的
 * `render`，由骨架 spread 到真正渲染可见内容的根节点（见 `TemplateMarkers` 的注释）。
 */
export function defineTemplate<S extends ZodRawShape>(def: TemplateDef<S>): Template<S> {
  const { render, ...rest } = def
  const contract = defineTemplateContract(rest)
  const markers: TemplateMarkers = { 'data-ddmc-template': templateKeyOf(contract.name), 'data-ddmc-version': contract.version }
  const wrappedRender: Template<S>['render'] = (props, slots, ctx) => render(props, slots, { ...ctx, markers })
  return { ...contract, render: wrappedRender }
}

/**
 * 供示例（demos）构造一个最简 BlockContext；`emit` 默认为空实现，交互测试可自行传入 spy 覆盖
 * （第二个参数）。`handler` 对任何事件名都返回一个转发给 `emit` 的回调——示例场景没有"页面绑定了
 * 哪些事件"这个概念，应该让每个控件都保持可交互（final-fix D4）；测试要断言"点击后 emit 被调用
 * 成什么样"时，传入 `vi.fn()` 当 emit，`handler(event)` 返回的回调调用后会转发到这个 spy。
 */
export function demoBlockContext(id = 'demo', emit: BlockContext['emit'] = () => {}): BlockContext {
  // `...args` 而不是显式的 `payload?: unknown` 形参：`press()`（0 个实参）要转发成 `emit('press')`
  // （1 个实参），不是 `emit('press', undefined)`（2 个实参，长度不同）——两者对 `emit` 内部读
  // `payload` 的值没有区别（都是 undefined），但会让 `expect(emit).toHaveBeenCalledWith('press')`
  // 这类按实参列表逐一比较的断言意外落空，把这层"到底传没传第二个参数"的偶然细节悄悄改变了。
  return { id, emit, handler: (event) => (...args: [payload?: unknown]) => emit(event, ...args) }
}
