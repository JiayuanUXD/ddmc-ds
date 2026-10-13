// 纯字符串/路径工具——刻意不依赖 `node:fs`/`node:url` 等 node 专属模块，可以被浏览器打包的代码
// 直接当值导入（阶段 3 任务 8 拆出来的独立文件：`manifest.ts` 顶部 `import { readFileSync } from
// 'node:fs'`，只要从那个模块 import 任何一个值——哪怕只用到这里这些纯函数——整个模块含
// `node:fs` 引用都会被打进浏览器产物，Vite 处理浏览器项目时会直接报
// `Module "node:fs" has been externalized for browser compatibility`。`packages/ui/src/contract/
// token-ref.ts` 需要 `cssVarFromPathSegments` 在浏览器可用的契约模块里跑，因此这几个函数不能再
// 待在 `manifest.ts` 里）。
//
// `manifest.ts` 用 `export * from './path-utils.js'` 重新导出这几个函数，保持
// `tools/token-lint`/`tools/figma`/`packages/page/scripts` 等既有的 node 端调用方
// （`from '@ddmc-ds/tokens/manifest'`）不用改 import 路径——它们本来就是纯 node 脚本，不受这个
// module 拆分影响；只有需要在浏览器代码里当值导入的新调用方（如 token-ref.ts）才需要改成直接从
// `@ddmc-ds/tokens/path-utils` 导入，绕开 `manifest.ts`。

// ── vars/values 属性访问路径（阶段 2 任务 4 需求 2：弃用机制）──────────────────────────────
// segmentToCamel/pathToAccessor 原来只是 packages/tokens/scripts/build.ts 里的本地函数，
// build.ts 用它把设计变量路径段（如 "brand-subtle"）转成 index.js 里 vars/values 嵌套对象的
// 属性名（"brandSubtle"）。token-lint 的 TL_DEPRECATED 要反过来识别源码里 `vars.<path>` 这种
// 引用是不是指向一个已弃用变量，`pnpm tokens:migrate` 要把它改写成替代变量的访问路径——三处
// 必须用同一份"路径 → 访问器"算法，否则会出现"改写了但 lint 认不出"（或反过来）的不一致，
// 所以挪到这里（唯一定义处）由三处共用，而不是 token-lint/migrate 各自再实现一份容易跑偏的版本。
//
// 与 docs/conventions/naming.md §2.6 一致：段内连字符转驼峰。例外：像 "0-5" 这样纯数字的小数
// 编码（naming.md §2.3：小数点换成连字符）驼峰化后会变成难以辨认的 "05"，保留连字符更清楚地
// 保留其含义（此时段名本身不是多词标识符，不存在真正的驼峰需求）。
export function segmentToCamel(seg: string): string {
  if (/^\d+-\d+$/.test(seg)) return seg
  return seg
    .split('-')
    .map((part, i) => (i === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join('')
}

/** 设计变量路径（"color.bg.brand-subtle"）转成 vars/values 对象的属性访问路径
 * （"color.bg.brandSubtle"）：逐段应用 segmentToCamel，用点号连接。 */
export function pathToAccessor(path: string): string {
  return path.split('.').map(segmentToCamel).join('.')
}

const escapeRegExpChars = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * 给定一个 vars/values 访问路径（pathToAccessor 的输出，如 "color.bg.brandSubtle"），构造一个
 * 能在源码文本里匹配 `vars.<path>` 引用的全局正则——点号写法（`vars.color.bg.brandSubtle`）与
 * 方括号写法（`vars['color']['bg']['brandSubtle']`，单双引号皆可）混用都能识别，每段结尾都是
 * 词边界（`\b`），不会把 `vars.space.oldSchool` 误判成对 `vars.space.old` 的引用。
 *
 * token-lint 的 TL_DEPRECATED（发现引用就报警告）与 `pnpm tokens:migrate`（发现引用就改写成
 * 替代路径）共用这一份识别逻辑；不支持整段用变量表达式当键（如 `vars[key]`）——那种写法本来
 * 就没法静态改写，只能人工处理，两处调用方对此都没有例外。
 */
export function accessorRefPattern(accessor: string, flags = 'g'): RegExp {
  // 方括号两侧的引号不要求成对（用 \1 反向引用会按"整条正则里第几个捕获组"编号，多段拼接后
  // 后面每一段的引号组都不是全局第 1 个，写死 \1 会指向前一段的捕获组，混用点号/方括号、
  // 混用单双引号时就会误判失配）——这里只做启发式扫描，不是严格的 JS 语法校验，两侧引号
  // 允许不同字符，换来不必为每一段动态计算反向引用编号。
  const body = accessor
    .split('.')
    .map((seg) => {
      const esc = escapeRegExpChars(seg)
      return `(?:\\.${esc}\\b|\\[['"]${esc}['"]\\])`
    })
    .join('')
  return new RegExp(`\\bvars${body}`, flags)
}

/**
 * 设计变量路径的语法：点号分隔的小写短横线路径，至少两段（如 "color.brand.default"、"promo-bar.discount-bg"、
 * "dimension.0-5"——数字、或数字-数字这类小数编码的段也合法）。只校验「长得像不像一个设计变量路径」，不查清单。
 * 原来定义在 `packages/ui/src/contract/token-ref.ts`（页面配置里 tokenKind 字段的语法校验），组件暗黑模式 D5 挪到这里做唯一定义：
 * 导出页「只内联用到的 CSS 变量」（`apps/export/scripts/css-variables.ts`）也要按同一个语法认出产物 JS 里的设计变量路径——组件运行时
 * 用 `resolveTokenVar` 把这种路径拼成变量名（Tag 的 tone、gradient），产物里只有路径字符串、没有 var(--x)。
 */
export const TOKEN_PATH_SYNTAX = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/

/**
 * 设计变量路径段数组对应的 CSS 变量名（阶段 2 任务 4 需求 5：字族变量命名统一；阶段 3 任务 8：
 * 从 `scripts/build.ts` 的本地函数 `cssVarFor` 挪到这里做唯一定义，`token-ref.ts` 也要用同一份
 * 算法从已校验的设计变量路径直接算出 CSS 变量名，不查表）。
 *
 * 通用规则是路径的点号与段内连字符都换成 "-"（"color.text.primary" → "--color-text-primary"）。
 * `font.family.*` 是唯一的例外：这两个变量（`font.family.base`/`.price`）没有语义层，
 * Tailwind v4 的 `--font-*` 是保留的字族主题命名空间，`theme.css` 的 `@theme` 块直接生成
 * `--font-<名>`，不是 `--font-family-<名>`。
 */
export function cssVarFromPathSegments(path: string[]): string {
  if (path[0] === 'font' && path[1] === 'family') return `--font-${path[2]}`
  return `--${path.join('-')}`
}

// ── 精简清单 + 存在性/$type 校验（阶段 3 修复轮 Track D，final-review.md I4）───────────────
//
// `LiteTokenManifest`/`isTokenOfKind` 原来定义在 `manifest.ts`（`loadLiteTokenManifest` 旁边）。
// I4 发现 `packages/page/src/validate.ts` 需要在**不牵连 `node:fs`** 的前提下调用 `isTokenOfKind`
// 才能校验 tokenKind 字段——`validate.ts` 经 `core.ts` 被 `apps/export`/文档站等浏览器 bundle
// 引用（`test/no-node-imports.test.ts` 只静态遍历本包内部的相对导入，不会拦到跨包引入的
// `node:fs`，但 Vite/Rolldown 真打包时一样会把整份 `manifest.ts`——包括它 `import { readFileSync }
// from 'node:fs'`——一起拉进图，哪怕只用到 `isTokenOfKind` 这一个不碰文件系统的函数）。
// `isTokenOfKind` 本来就是纯函数（只做 `byType[kind]?.includes(path)`），跟这个文件其它工具函数
// 一样不依赖 `node:fs`，因此把它与它的入参类型 `LiteTokenManifest` 一起挪到这里；`manifest.ts`
// 继续 `export * from './path-utils.js'`（本文件顶部注释提到的既有机制）重新导出，`packages/page`/
// `packages/ui/test`/`packages/tokens/test` 等既有的 `from '@ddmc-ds/tokens/manifest'` 导入方
// 不用改一行；只有需要在浏览器可执行代码里当值导入的新调用方（`packages/page/src/validate.ts`）
// 才改成直接从 `@ddmc-ds/tokens/path-utils` 导入——与 `token-ref.ts` 当初需要
// `cssVarFromPathSegments` 时的理由完全一致。

/** 精简清单（阶段 3 任务 8）：按 `$type` 分组的设计变量路径列表。完整定义/字段说明见
 * `manifest.ts` 的 `LiteTokenManifest`——这里只放类型与消费它的纯函数，读取/校验清单文件仍然是
 * `manifest.ts` 的 `loadLiteTokenManifest`（需要 `node:fs`）的职责。 */
export interface LiteTokenManifest {
  version: 1
  generatedAt: string
  byType: Record<string, string[]>
}

/**
 * 校验一个设计变量路径是否已登记、且 `$type` 与 `kind`（如 `"color"`、`"gradient"`）一致。
 * 存在性/`$type` 校验的唯一实现，供 `check:pages`、`apps/export` 的导出期校验与各包测试复用，
 * 不在多处各自实现一遍 `byType[kind]?.includes(path)`。
 */
export function isTokenOfKind(manifest: LiteTokenManifest, path: string, kind: string): boolean {
  return manifest.byType[kind]?.includes(path) ?? false
}
