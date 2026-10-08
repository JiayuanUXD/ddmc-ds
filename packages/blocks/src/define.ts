// 楼层与骨架定义接口（共享接口 C 的节点安全实现）。只导入 react（仅用 createElement 组装观测标记
// 外壳，不含 JSX 语法，因此本文件保持 .ts 后缀而不是 .tsx）、zod 类型与 @ddmc-ds/ui/contracts——
// 不导入 @ddmc-ds/ui、@ddmc-ds/biz 的主入口（那两个主入口间接引入 antd-mobile 与它的 CSS），
// 保证 `@ddmc-ds/blocks/contracts`（src/contracts.ts）能在纯 node/tsx 环境加载（阶段方案 P1-R5）。
import { createElement } from 'react'
import type { ReactNode } from 'react'
import type { ZodObject, ZodRawShape } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import type { Contract, ContractDef, ContractEvent } from '@ddmc-ds/ui/contracts'

// ── 楼层事件 → ctx.handler/ctx.emit 的类型推导（阶段 3 任务 2 裁决 2） ─────────────
//
// `E` 是楼层契约 `events` 字段的字面量元组类型（如
// `readonly [{name:'claim';label:string;payload:typeof couponIdPayload}, {name:'scopePress';...}]`），
// 由 `defineBlock`/`defineBlockContract` 的 `const E` 类型参数从调用方传入的 def 对象推导出来——
// 不是运行时值，只用于让 `BlockContext<E>` 按"这个楼层到底有哪些事件、每个事件的载荷长什么样"
// 具体化 `handler`/`emit` 的类型。没有声明 `events` 字段的楼层（如 PriceEstimate）`E` 落到默认值
// `readonly []`，`EventNames<readonly []>` 是 `never`，`ctx.handler`/`ctx.emit` 因此不接受任何事件名
// ——没有事件的楼层，调用 handler/emit 本身就应该是编译期错误，不是运行时才发现"这个事件不存在"。
//
// `BlockContext` 不指定类型参数时（如 demoBlockContext 的返回类型）落到默认值
// `readonly ContractEvent[]`（`name: string`，不是具体字面量），`EventNames` 因此是普通
// `string`——demo 场景没有"页面绑定了哪些事件"这个概念，理应对任何事件名都放行（沿用下面
// demoBlockContext 原有的注释里的理由）。

/** E 里所有事件的字面量名组成的联合类型；`E[number]` 是"元组退化成的元素联合"，取每个元素的 `name`
 * 字段字面量类型，天然得到一个字符串字面量联合（如 `'claim' | 'scopePress'`）。 */
type EventNames<E extends readonly ContractEvent[]> = E[number]['name']

/** 事件 K（必须是 E 里某个事件的字面量名）对应的 payload 类型：用 `Extract` 按字面量 `name` 从元组
 * 退化出的元素联合里挑出恰好那一个事件对象，取它的 `payload` 字段。这个事件没有 payload（字段本身
 * 是 `undefined`）时结果是 `undefined`。 */
type EventPayloadOf<E extends readonly ContractEvent[], K extends string> = Extract<E[number], { name: K }>['payload']

/** ctx.handler(event)/ctx.emit(event, ...) 除事件名外的参数列表（裁决 2："有 payload 的事件，handler
 * 的参数类型是 z.infer；没有 payload 的事件给 `() => void`"）：payload 存在时是"恰好一个必填参数"
 * 的单元素元组，不存在时是空元组——用元组类型 spread 进函数参数列表，"没有 payload"因此对应"不能
 * 传参数"，不是"可以传 undefined"（否则 `careGuidePress()` 与 `claim({couponId:'x'})` 会被同一个
 * "参数可选"的宽松签名接纳，`careGuidePress('随便传点什么')` 这种明显错误的调用也不会被拒绝）。 */
type EventArgs<E extends readonly ContractEvent[], K extends string> =
  EventPayloadOf<E, K> extends ZodObject<ZodRawShape> ? [payload: import('zod').infer<EventPayloadOf<E, K>>] : []

/** 楼层实例在页面里的运行时上下文，由页面引擎（Task 7）在渲染楼层时注入。`E` 是这个楼层契约的
 * `events` 字面量元组（见上方注释），未指定时默认宽化为 `readonly ContractEvent[]`（demo 场景，
 * 接受任意事件名）。 */
export interface BlockContext<E extends readonly ContractEvent[] = readonly ContractEvent[]> {
  /** 楼层实例 id */
  id: string
  /** 触发一个楼层事件；页面配置里的 on.<event> 据此匹配（共享接口 D）。事件名必须是契约 events 里
   * 声明过的名字；该事件有 payload 时必须传、没有 payload 时不能传（裁决 2）。 */
  emit: <K extends EventNames<E>>(event: K, ...args: EventArgs<E, K>) => void
  /**
   * 只在页面配置给这个事件绑定了动作（`on[event]` 非空）时才返回一个回调，否则返回 `undefined`
   * （final-fix D4，阶段方案 P1-R11："不允许出现看起来能点、其实是空操作的可聚焦控件"）。楼层不再
   * 无条件地传 `() => ctx.emit('xxx')` 给底层控件——那样即使页面完全没绑定这个事件，控件也会渲染成
   * 一个按下去什么都不会发生的真按钮。改为 `const press = ctx.handler('press')`，再把 `press`
   * （可能是 `undefined`）交给 `OptionalPressable`/`Button` 这类"回调缺席时渲染不可交互元素"的组件；
   * 需要携带载荷时按 `press && (() => press(payload))` 包一层。
   */
  handler: <K extends EventNames<E>>(event: K) => ((...args: EventArgs<E, K>) => void) | undefined
}

export interface BlockDef<S extends ZodRawShape, E extends readonly ContractEvent[] = readonly []>
  extends Omit<ContractDef<S>, 'layer' | 'events'> {
  /** 允许放入的页面插槽名，如 ['content']、['footer'] */
  slots: string[]
  events?: E
  /**
   * 楼层在「不滚动的内容区」里吃满剩余高度（接手 T7，评审 I4）：一级页骨架 `scrollContent: false` 时内容区是
   * `flex flex-col overflow-hidden` 的等高容器，楼层要自己在剩余高度里滚动（分类页右侧列表）。为 true 时外包的
   * `data-ddmc-block` 元素加 `flex flex-1 flex-col min-h-0`，楼层根节点再用 `flex-1` 就能拿到确定的高度；
   * 不设时外包元素是普通块，高度由内容撑开（会被内容区裁掉，滚不动）。只影响渲染，不进契约与清单。
   */
  fillHeight?: boolean
  render: (props: import('zod').infer<ZodObject<S>>, ctx: BlockContext<E>) => ReactNode
}

/** 楼层契约：Contract 加上 slots，不含 render——`@ddmc-ds/blocks/contracts` 消费的形状 */
export type BlockContract<S extends ZodRawShape, E extends readonly ContractEvent[] = readonly ContractEvent[]> = Omit<Contract<S>, 'events'> & {
  events?: E
  slots: string[]
}
/**
 * 完整楼层：契约 + render，结构上可当 BlockContract 使用（Block 是 BlockContract 的子类型）。
 *
 * `render` 特意用方法简写语法（`render(...): ReactNode`），不是属性箭头函数类型
 * （`render: (...) => ReactNode`）：TypeScript 在 `strictFunctionTypes` 下只对"属性"形式的函数类型
 * 做参数逆变检查，方法简写形式按历史惯例走双变检查。页面引擎（Task 7）的 `Registry.blocks` 需要
 * 把一堆具体 props 形状、具体事件元组互不相同的楼层（`Block<{count:...}, E1>`、
 * `Block<{title:...}, E2>` ……）放进同一个 `Record<string, Block<any, any>>`；用属性箭头函数类型时，
 * `Block<any, any>` 的 `render` 参数被具体化后，逆变检查会拒绝任何具体形状的 `Block<S,E>`
 * （阶段方案 fix round 1 #3；`packages/page/src/registry.ts` 原来为此加了 `toAnyBlock`/
 * `toAnyTemplate` 两个逐项转换的辅助函数，方法简写从根上解决后就不需要了）。方法简写下的双变检查
 * 理论上不如逆变检查"安全"，但这里的 `any` 只用于注册表这一层集合类型，实际调用 `render` 时
 * 传入的 props/ctx 总是先经过这个楼层自己的 `props` 契约解析、页面引擎按 `entry.on` 现场构造
 * （`PageView` 渲染前一定会 `safeParse`，`emit`/`handler` 的具体实现天然认识运行时事件名字符串），
 * 不会真的把不匹配的东西传进去。
 */
export type Block<S extends ZodRawShape, E extends readonly ContractEvent[] = readonly ContractEvent[]> = BlockContract<S, E> & {
  render(props: import('zod').infer<ZodObject<S>>, ctx: BlockContext<E>): ReactNode
}

/**
 * 只生成楼层契约（不含 render，也不做观测标记外包），供 defineBlock 与 `contracts.ts` 共用，
 * 避免"生成契约"这段逻辑两处各写一份。`<name>.contract.ts` 导出的定义数据在两个入口里各调用一次，
 * 属于预期的重复计算，不是重复维护数据本身（数据只在 `<name>.contract.ts` 里写一份）。
 *
 * `const E`（TS 5 const 类型参数）：调用方传入的 def 字面量对象里，`events` 数组每个元素的 `name`
 * 字段按字面量类型推导（等价于给这个字面量整体做了 `as const`），不是宽化成 `string`——这是
 * `BlockContext<E>` 能把 `ctx.handler('claim')` 按事件名精确分发出对应 payload 类型的前提。这只在
 * def 对象是"新鲜"字面量（或对字面量的直接 spread）时才有效：`<name>.contract.ts` 导出的 `xxxDef`
 * 必须自己先用同样的手法保住字面量类型（见每个 `<name>.contract.ts` 顶部用到的 `blockDef` identity
 * helper，定义在本文件末尾），否则字面量在 `xxxDef` 声明的那一刻已经宽化，`defineBlock`/
 * `defineBlockContract` 这里的 `const E` 无从补救。
 *
 * 返回值末尾的 `as BlockContract<S, E>`：`defineContract` 的签名只知道 `S`，不知道 `E`
 * （避免让 `@ddmc-ds/ui` 的契约基础设施认识楼层专属的事件类型推导），它返回的 `Contract<S>` 因此把
 * `events` 字段的静态类型宽化回 `readonly ContractEvent[] | undefined`——运行时那个数组明明还是
 * 原来的 `E`（只是 spread 时类型信息跟不上），这里补一个断言把精确类型还原回来，不是掩盖类型错误。
 */
export function defineBlockContract<S extends ZodRawShape, const E extends readonly ContractEvent[] = readonly []>(
  def: Omit<BlockDef<S, E>, 'render'>,
): BlockContract<S, E> {
  // fillHeight 只影响渲染（见 BlockDef.fillHeight），不进契约与清单
  const { slots, fillHeight: _fillHeight, ...contractDef } = def
  const contract = defineContract({ ...contractDef, layer: 'block' })
  return { ...contract, slots } as BlockContract<S, E>
}

/**
 * 定义一个完整楼层：内部调用 defineContract（layer 固定为 'block'），渲染时外包一层带
 * data-ddmc-block / data-ddmc-block-id / data-ddmc-version 观测标记的元素（阶段方案 P1-R8）；
 * `fillHeight: true` 时这层外包元素再带 `flex flex-1 flex-col min-h-0`（见 BlockDef.fillHeight）。
 * `const E` 的作用与 `defineBlockContract` 相同（见上方注释）。
 */
export function defineBlock<S extends ZodRawShape, const E extends readonly ContractEvent[] = readonly []>(def: BlockDef<S, E>): Block<S, E> {
  const { render, ...rest } = def
  const contract = defineBlockContract(rest)
  const fillClass = def.fillHeight ? { className: 'flex flex-1 flex-col min-h-0' } : {}
  const wrappedRender: Block<S, E>['render'] = (props, ctx) =>
    createElement(
      'div',
      { 'data-ddmc-block': contract.name, 'data-ddmc-block-id': ctx.id, 'data-ddmc-version': contract.version, ...fillClass },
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

/** 骨架实例在页面里的运行时上下文。与 `BlockContext<E>` 同构（阶段 4–5 修复波 Track 7.2：
 * 评审 M 清单指出骨架的 `emit`/`handler` 一直写成 `(event: string)`，等于骨架事件也没有按契约推导
 * 类型——`ctx.handler('tabChang')` 这种拼错的事件名在骨架里是合法的，只在运行时静默失效）；差别只有
 * `markers`（只在 `defineTemplate` 内部注入给骨架自己的 render）与 `closeOverlay`（浮层骨架用）。 */
export interface TemplateContext<E extends readonly ContractEvent[] = readonly ContractEvent[]> {
  closeOverlay?: () => void
  /** 触发一个骨架事件（如 primary 的 `tabChange`、secondary 的 `back`/`cart`/`share`）；事件名必须是
   * 契约 events 里声明过的名字，有 payload 时必须传、没有 payload 时不能传。 */
  emit?: <K extends EventNames<E>>(event: K, ...args: EventArgs<E, K>) => void
  /** 只在页面配置给这个事件绑定了动作时返回回调，否则 `undefined`（同 `BlockContext.handler`）。 */
  handler?: <K extends EventNames<E>>(event: K) => ((...args: EventArgs<E, K>) => void) | undefined
}

export interface TemplateDef<S extends ZodRawShape, E extends readonly ContractEvent[] = readonly []>
  extends Omit<ContractDef<S>, 'layer' | 'events'> {
  /** 骨架提供的插槽名，如 secondary: ['content', 'footer']；sheet: ['content'] */
  slots: string[]
  events?: E
  /**
   * `ctx.markers` 由 `defineTemplate` 注入，骨架作者必须把它 spread 到自己渲染出的、真正包含
   * 可见内容的那个根节点上（有的骨架直接返回一个 div，spread 在那个 div 上；有的骨架包一层会
   * portal 的 ui 组件，需要那个组件本身支持转发 data-* 属性，spread 给它）。
   * `emit` 与 `handler` 由页面渲染器注入，用于骨架级事件分发（如标题栏返回、购物车、分享）。
   */
  render: (props: import('zod').infer<ZodObject<S>>, slots: Record<string, ReactNode>, ctx: TemplateContext<E> & { markers: TemplateMarkers }) => ReactNode
}

/** 骨架契约：Contract 加上 slots，不含 render */
export type TemplateContract<S extends ZodRawShape, E extends readonly ContractEvent[] = readonly ContractEvent[]> = Omit<
  Contract<S>,
  'events'
> & {
  slots: string[]
  events?: E
}
/**
 * 完整骨架：契约 + render。对外（页面引擎、demos、测试）的 `render` 签名比 `TemplateDef` 少一个
 * `markers`——那是 `defineTemplate` 内部算好、注入给骨架自己 render 用的，外部调用方不需要
 * （也不应该）自己构造它。
 *
 * `render` 同样用方法简写语法，理由与 `Block` 一致（见上方注释）：`Registry.templates` 也是
 * `Record<string, Template<any>>`，需要放进一堆具体 props 形状互不相同的骨架。
 */
export type Template<S extends ZodRawShape, E extends readonly ContractEvent[] = readonly ContractEvent[]> = TemplateContract<S, E> & {
  render(props: import('zod').infer<ZodObject<S>>, slots: Record<string, ReactNode>, ctx: TemplateContext<E>): ReactNode
}

/** 只生成骨架契约（不含 render），供 defineTemplate 与 `contracts.ts` 共用，理由同 defineBlockContract */
export function defineTemplateContract<S extends ZodRawShape, const E extends readonly ContractEvent[] = readonly []>(
  def: Omit<TemplateDef<S, E>, 'render'>,
): TemplateContract<S, E> {
  const { slots, events, ...contractDef } = def
  const contract = defineContract({ ...contractDef, layer: 'block' })
  return { ...contract, slots, events }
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
 * 定义一个完整骨架：内部调用 defineContract（layer 固定为 'block'）。
 * 不外包任何元素——把 `data-ddmc-template`/`data-ddmc-version` 通过 `ctx.markers` 交给骨架自己的
 * `render`，由骨架 spread 到真正渲染可见内容的根节点（见 `TemplateMarkers` 的注释）。
 */
export function defineTemplate<S extends ZodRawShape, const E extends readonly ContractEvent[] = readonly []>(
  def: TemplateDef<S, E>,
): Template<S, E> {
  const { render, ...rest } = def
  const contract = defineTemplateContract(rest)
  const markers: TemplateMarkers = { 'data-ddmc-template': templateKeyOf(contract.name), 'data-ddmc-version': contract.version }
  const wrappedRender: Template<S, E>['render'] = (props, slots, ctx) => render(props, slots, { ...ctx, markers })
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
  //
  // `emit as (event: string, ...args: [payload?: unknown]) => void`：`BlockContext['emit']`
  // （默认的宽事件元组）是一个泛型方法——按事件名 `K` 分发出 `EventArgs<E,K>`，`K` 在这个函数体内部
  // 是尚未具体化的类型参数，`EventArgs<宽元组,K>` 因此是一个无法化简的条件类型，TypeScript 没办法
  // 验证固定形状的 `[payload?: unknown]` 一定落在它的某一个分支里（这不是运行时问题：demo 场景
  // 本来就没有"这个事件到底有没有 payload"的静态信息，`handler`/`emit` 的具体实现只是把参数原样转发）。
  // 这里转成一个具体的、非 `any` 的函数类型来调用，把"调用点"与"泛型签名"之间这道 TypeScript 目前
  // 无法自动打通的缝合起来，不改变任何运行时行为。
  const call = emit as (event: string, ...args: [payload?: unknown]) => void
  return { id, emit, handler: (event) => (...args: [payload?: unknown]) => call(event, ...args) }
}

// ── `<name>.contract.ts` 声明 def 字面量的 identity helper（阶段 3 任务 2 裁决 2） ──────────
//
// 之前每个 `<name>.contract.ts` 直接 `export const xxxDef = {...} satisfies Omit<BlockDef<S>,
// 'render'>`：`satisfies` 只检查字面量是否符合目标形状，不改变表达式自身的类型——但对象字面量在
// 没有任何"要求保留字面量"的上下文时，仍然按 TypeScript 默认的宽化规则推导（`events:
// [{name:'claim',...}]` 里的 `'claim'` 被宽化成 `string`，数组本身宽化成 `ContractEvent[]` 而不是
// 元组）。`defineBlock`/`defineBlockContract` 的 `const E` 只能保住"调用那一刻"传入的字面量参数的
// 类型；如果 `xxxDef` 已经在自己的声明处被宽化，等它被 spread 进 `defineBlock({...xxxDef, render})`
// 时字面量信息已经丢了，`const E` 无从补救。
//
// `blockDef`/`templateDef` 是两个"顺便做形状校验"的 identity helper：参数类型与 `satisfies` 原来
// 检查的目标类型一样（漏填必填字段、字段名打错都会在调用处报错），但 `S`/`E` 都是（`blockDef` 的）
// `const` 类型参数、返回类型直接复用参数类型——字面量因此原样保留，包括 `events` 数组每个元素的
// 字面量 `name` 与元组形态。
export function blockDef<S extends ZodRawShape, const E extends readonly ContractEvent[] = readonly []>(
  def: Omit<BlockDef<S, E>, 'render'>,
): Omit<BlockDef<S, E>, 'render'> {
  return def
}

/** `<name>.contract.ts` 声明骨架 def 字面量时用它包一层，取代 `satisfies Omit<TemplateDef<S>,
 * 'render'>`（见上方模块注释）。骨架事件元组保留字面量形态。 */
export function templateDef<S extends ZodRawShape, const E extends readonly ContractEvent[] = readonly []>(
  def: Omit<TemplateDef<S, E>, 'render'>,
): Omit<TemplateDef<S, E>, 'render'> {
  return def
}
