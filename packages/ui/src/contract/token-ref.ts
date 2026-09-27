// Task 8 裁决 2：Tag（及以后其它组件）自定义色调/渐变的取值必须是设计变量路径，不接受任意
// 字符串。fix round 1 #2（ruling P3-R16）重新划定了这里的职责边界：
//
// 这个模块是浏览器可执行的组件运行时的一部分——`tag.contract.ts` 经 `packages/ui/src/contracts.ts`/
// `src/index.ts` 被打进 dist-html、文档站首屏。审校发现 fix round 1 之前的版本在这里 import
// `@ddmc-ds/tokens/tokens-lite.json`（哪怕只有路径字符串的精简清单）校验路径是否真的已登记、`$type`
// 是否匹配，导致清单里的设计变量路径字符串与校验提示文案原样出现在导出产物里——检查一个路径是否
// 存在，是写页面/组件代码时的「授权时校验」，运行时只需要「路径 → CSS 变量」这一步纯字符串计算。
//
// 现在这里只做两件事，且都不需要读任何清单：
// - `tokenPathSchema(kind)`：只做【语法】校验（是不是一个点号分隔的小写短横线路径），`kind` 仅用于
//   错误提示文案。
// - `resolveTokenVar(path)`：纯字符串计算（路径 → CSS 变量引用），不做存在性检查。
//
// 存在性/`$type` 校验搬到了 node 端：`@ddmc-ds/tokens/manifest` 的 `isTokenOfKind`（与
// `loadTokenManifest` 同一个文件，node 专属，读本地文件系统）。这样：
// - 不需要再纠结"清单多小才算安全打进浏览器产物"（fix round 1 之前已经从完整清单 300KB+ 一路
//   优化到精简清单约 13KB，但只要清单本身还在浏览器产物里，无论多小都不是"运行时只需要 CSS 变量
//   映射"该有的样子）；
// - `packages/ui/test/token-ref.test.ts`、`packages/ui/test/tag.test.tsx` 直接从
//   `@ddmc-ds/tokens/manifest` import `isTokenOfKind`/`loadLiteTokenManifest` 调用（这些是测试
//   文件，不会被打进任何运行时产物，`ui` 依赖 `tokens` 本来就是合法的依赖方向）；
//   `packages/page`（`check:pages`）需要时也从同一个入口调用，不在多处各自实现一遍。
import { cssVarFromPathSegments } from '@ddmc-ds/tokens/path-utils'
import { z } from 'zod'

export type TokenValueKind = 'color' | 'gradient'

const KIND_LABEL: Record<TokenValueKind, string> = { color: '颜色', gradient: '渐变' }

// 点号分隔的小写短横线路径，至少两段（如 "color.brand.default"、"promo-bar.discount-bg"、
// "dimension.0-5"——数字、或数字-数字这类小数编码的段也合法，见 path-utils.ts 顶部注释）。只校验
// "长得像不像一个设计变量路径"，不校验这个路径是否真的存在、`$type` 是否匹配——那两项需要清单，
// 属于 node 端权威校验（见上方模块注释）。
const TOKEN_PATH_SYNTAX = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/

/**
 * 生成一个「设计变量路径」zod 校验：只做语法检查（见上方 `TOKEN_PATH_SYNTAX`），不查清单。
 * `kind` 只影响错误提示文案（"颜色"/"渐变"），不影响校验结果——路径是否真的已登记、`$type` 是否与
 * `kind` 一致，交给 node 端权威校验（`@ddmc-ds/tokens/manifest` 的 `isTokenOfKind`，供 `check:pages`
 * 与测试调用）。
 */
export function tokenPathSchema(kind: TokenValueKind) {
  return z
    .string()
    .regex(TOKEN_PATH_SYNTAX, `不是合法的设计变量路径格式（应为点号分隔的小写短横线路径，如 "color.brand.default"），这里需要一个${KIND_LABEL[kind]}类设计变量路径`)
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
