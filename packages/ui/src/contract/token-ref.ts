// Task 8 裁决 2：Tag（及以后其它组件）自定义色调/渐变的取值必须是设计变量路径，不接受任意
// 字符串。fix round 1 #2（ruling P3-R16）重新划定了这里的职责边界：
//
// 这个模块是浏览器可执行的组件运行时的一部分——`tag.contract.ts` 经 `packages/ui/src/contracts.ts`/
// `src/index.ts` 被打进 dist-html、文档站首屏。审校发现 fix round 1 之前的版本在这里 import
// `@ddmc-ds/tokens/tokens-lite.json`（哪怕只有路径字符串的精简清单）校验路径是否真的已登记、`$type`
// 是否匹配，导致清单里的设计变量路径字符串与校验提示文案原样出现在导出产物里——检查一个路径是否
// 存在，是写页面/组件代码时的「授权时校验」，运行时只需要「路径 → CSS 变量」这一步纯字符串计算。
//
// 现在这里只做三件事，且都不需要读任何清单：
// - `tokenPathSchema(kind)`：只做【语法】校验（是不是一个点号分隔的小写短横线路径），`kind` 仅用于
//   错误提示文案；同时把 `kind` 记成 `.meta({ tokenKind: kind })`（阶段 3 修复轮 Track D，
//   final-review.md I4）——纯 schema 层面的标注，不查清单，`z.toJSONSchema` 会把它透传进最终的
//   JSON Schema（哪怕字段经过 `.optional()` 包装：`.meta()` 挂在 `tokenPathSchema` 返回的原始
//   ZodString 上，`coreOf`／`toJSONSchema` 都会顺着 `.unwrap()` 找到同一个实例），供
//   `packages/page/scripts/manifest.ts` 生成 `enum`、`walkTokenKindFields`（见下）与
//   `packages/page` 的校验器复用，不用另外维护一份"哪些字段是 tokenKind"的清单。
// - `resolveTokenVar(path)`：纯字符串计算（路径 → CSS 变量引用），不做存在性检查。
// - `walkTokenKindFields(schema, value)`：递归找出 props 对象里每一处标了 `tokenKind` 的字段实际
//   取值（I4 修复：此前"the page validator walks block props"这句话没有对应实现，`packages/page`
//   从未调用过 `isTokenOfKind`）。只做 schema/值的结构遍历，不读任何清单、不做存在性判断——判断
//   一个路径是否真的已登记、`$type` 是否匹配，仍然是 `isTokenOfKind` 的职责，这里只负责"告诉调用方
//   在哪、是什么 kind、当前取值是什么"，遵守 P3-R16："ui 运行时必须保持无清单"。
//
// 存在性/`$type` 校验搬到了 node 端：`@ddmc-ds/tokens/path-utils` 的 `isTokenOfKind`（纯函数，
// 阶段 3 修复轮 Track D 从 `manifest.ts` 挪过来——它本来就不碰 `node:fs`，挪到这个刻意保持浏览器
// 安全的文件后，`packages/page/src/validate.ts` 才能在不牵连 `node:fs` 的前提下直接调用它；
// `manifest.ts` 继续 `export * from './path-utils.js'` 重新导出，不影响既有 `from
// '@ddmc-ds/tokens/manifest'` 的导入方）。这样：
// - 不需要再纠结"清单多小才算安全打进浏览器产物"（fix round 1 之前已经从完整清单 300KB+ 一路
//   优化到精简清单约 13KB，但只要清单本身还在浏览器产物里，无论多小都不是"运行时只需要 CSS 变量
//   映射"该有的样子）；
// - `packages/ui/test/token-ref.test.ts`、`packages/ui/test/tag.test.tsx` 直接从
//   `@ddmc-ds/tokens/manifest` import `isTokenOfKind`/`loadLiteTokenManifest` 调用（这些是测试
//   文件，不会被打进任何运行时产物，`ui` 依赖 `tokens` 本来就是合法的依赖方向）；
//   `packages/page`（`check:pages`）需要时也从同一个入口调用，不在多处各自实现一遍。
import { coreOf } from './define-contract.js'
import { cssVarFromPathSegments, TOKEN_PATH_SYNTAX } from '@ddmc-ds/tokens/path-utils'
import { z } from 'zod'
import type { ZodType } from 'zod'

export type TokenValueKind = 'color' | 'gradient'

/** kind → 中文名，用于校验错误提示文案；导出给 `@ddmc-ds/page` 的校验器拼 `E_TOKEN_PATH` 消息复用，
 * 不在那边再重复维护一份同样的映射（阶段 3 修复轮 Track D）。 */
export const TOKEN_KIND_LABEL: Record<TokenValueKind, string> = { color: '颜色', gradient: '渐变' }

// TOKEN_PATH_SYNTAX：点号分隔的小写短横线路径，至少两段（如 "color.brand.default"、"promo-bar.discount-bg"、
// "dimension.0-5"）。只校验"长得像不像一个设计变量路径"，不校验这个路径是否真的存在、`$type` 是否匹配——那两项需要清单，
// 属于 node 端权威校验（见上方模块注释）。定义在 @ddmc-ds/tokens/path-utils（组件暗黑模式 D5 挪过去：导出页剪掉没用到的
// CSS 变量时要按同一个语法认出产物里的设计变量路径，见 apps/export/scripts/css-variables.ts）。

/**
 * 生成一个「设计变量路径」zod 校验：只做语法检查（见上方 `TOKEN_PATH_SYNTAX`），不查清单。
 * `kind` 只影响错误提示文案（"颜色"/"渐变"），不影响校验结果——路径是否真的已登记、`$type` 是否与
 * `kind` 一致，交给 node 端权威校验（`@ddmc-ds/tokens/path-utils` 的 `isTokenOfKind`，供
 * `check:pages` 与测试调用）。
 *
 * `.meta({ tokenKind: kind })`（阶段 3 修复轮 Track D，final-review.md I4）：把 `kind` 直接标注在
 * 返回的 schema 上，调用方（如 `tag.contract.ts` 的 `tone.bg`/`gradient`）不需要在自己的
 * `.meta({label, description})` 里重复写一遍 `tokenKind`——两次 `.meta()` 调用分别挂在
 * "该字段后续可能被 `.optional()` 包装前的原始 schema" 与 "包装后的最终 schema" 两个不同的对象上，
 * `coreOf`（解包 optional/default 等）与 `z.toJSONSchema` 都能正确合并出同一个字段上的全部元信息
 * （用一个字面量对象 + `z.toJSONSchema` 的最小复现实验验证过：`z.string().meta({tokenKind:'color'})
 * .optional().meta({label:'x'})` 生成的 JSON Schema 节点同时带有 `label`/`type`/`tokenKind` 三个
 * 键），因此每个 tokenKind 字段的 kind 与"这里需要哪种设计变量路径"的判定永远保持一致，不会因为
 * 两处分别手写而走样。
 */
export function tokenPathSchema(kind: TokenValueKind) {
  return z
    .string()
    .regex(TOKEN_PATH_SYNTAX, `不是合法的设计变量路径格式（应为点号分隔的小写短横线路径，如 "color.brand.default"），这里需要一个${TOKEN_KIND_LABEL[kind]}类设计变量路径`)
    .meta({ tokenKind: kind })
}

/** `walkTokenKindFields` 单条结果：一个标了 `tokenKind` 的字段在 props 对象里的位置、kind 与当前
 * 取值。`path` 用 `(string | number)[]`（对象键或数组下标），与 `@ddmc-ds/page` 的 `PathSegment`
 * 结构上兼容，调用方直接拼进自己的 JSON Pointer 路径即可，不需要转换。 */
export interface TokenKindFieldRef {
  path: (string | number)[]
  kind: TokenValueKind
  value: string
}

/**
 * 递归找出 props 对象里每一处标了 `tokenKind` 的字段的实际取值（阶段 3 修复轮 Track D，
 * final-review.md I4："the page validator walks block props (through the contracts)"）。
 *
 * 用 `coreOf`（`define-contract.ts`）跳过 `.optional()`/`.default()`/`.nullable()` 等包装，
 * 找到真正声明了 `tokenKind` 的叶子（`tokenPathSchema` 返回的 `ZodString`）、或需要继续下钻的
 * `ZodObject`/`ZodArray`；`value` 同步跟着 schema 下钻，缺失（可选字段未传）时对应分支直接返回
 * 空数组，不往下强行取属性。
 *
 * 这个函数只做 schema/值的结构遍历，**不读任何设计变量清单**——是否真的已登记、`$type` 是否匹配，
 * 由调用方（`@ddmc-ds/page` 的校验器）拿到 `{path, kind, value}` 之后自己用 `isTokenOfKind` 判断，
 * 遵守 P3-R16"ui 运行时必须保持无清单"的边界，也因此可以被 `packages/ui` 的组件运行时安全导出。
 */
export function walkTokenKindFields(schema: ZodType, value: unknown, path: readonly (string | number)[] = []): TokenKindFieldRef[] {
  return walkMetaTaggedStringFields(schema, value, 'tokenKind', path).map((field) => ({
    path: field.path,
    kind: field.meta as TokenValueKind,
    value: field.value,
  }))
}

/** `walkMetaTaggedStringFields` 单条结果：一个标了某个元数据键（`tokenKind`/`iconName` 等）的
 * 字符串字段在 props 对象里的位置、该元数据的取值与当前字符串取值。 */
export interface MetaTaggedStringField {
  path: (string | number)[]
  meta: string
  value: string
}

/**
 * 按元数据键递归找出 props 对象里每一处"标了这个键"的字符串字段（阶段 4–5 修复波 Track 6）。
 * `walkTokenKindFields`（设计变量路径）与 `icon-name.ts` 的 `walkIconNameFields`（图标名）共用这一份
 * 下钻逻辑：两者的需求完全同构——"契约里标了这个字段有特殊语义，node 端拿实际取值去清单里核对"，
 * 各写一份 ZodObject/ZodArray/optional 解包会很快走样。
 */
export function walkMetaTaggedStringFields(
  schema: ZodType,
  value: unknown,
  metaKey: string,
  path: readonly (string | number)[] = [],
): MetaTaggedStringField[] {
  const core = coreOf(schema)
  const meta = (core as { meta?: () => Record<string, unknown> | undefined }).meta?.()
  if (meta?.[metaKey] !== undefined) {
    return typeof value === 'string' ? [{ path: [...path], meta: String(meta[metaKey]), value }] : []
  }
  if (core instanceof z.ZodObject) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return []
    const record = value as Record<string, unknown>
    const out: MetaTaggedStringField[] = []
    for (const key of Object.keys(core.shape)) {
      out.push(...walkMetaTaggedStringFields(core.shape[key] as ZodType, record[key], metaKey, [...path, key]))
    }
    return out
  }
  if (core instanceof z.ZodArray) {
    if (!Array.isArray(value)) return []
    const out: MetaTaggedStringField[] = []
    value.forEach((item, i) => out.push(...walkMetaTaggedStringFields(core.element as ZodType, item, metaKey, [...path, i])))
    return out
  }
  return []
}

/**
 * 把设计变量路径（如 `"color.brand.default"`、`"promo-bar.discount-bg"`）解析成对应的 CSS 变量
 * 引用字符串（如 `"var(--color-brand-default)"`），供组件在渲染时使用。CSS 变量名从路径用
 * `cssVarFromPathSegments` 直接算出，不查清单。
 *
 * 纯字符串计算，不做存在性检查：调用前应已经过 `tokenPathSchema`（语法）与 node 端 `isTokenOfKind`
 * （存在性/`$type`）校验；传入未登记的路径不会抛错，只会算出一个在 CSS 里引用不到真实变量的字符串
 * （该样式属性不生效，是渲染结果的问题，不是这个函数该负责报告的运行时错误）。
 */
export function resolveTokenVar(path: string): string {
  return `var(${cssVarFromPathSegments(path.split('.'))})`
}
