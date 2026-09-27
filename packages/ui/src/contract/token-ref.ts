// Task 8 裁决 2：Tag（及以后其它组件）自定义色调/渐变的取值必须是设计变量路径，不接受任意
// 字符串，并按路径对应的 $type 限制（颜色类字段只能引用 color，渐变字段只能引用 gradient）。
//
// 依赖方向说明（对应 task-8-brief.md「Before You Begin」提到的坑，实测踩到过两次，都记录下来）：
//
// 1. 第一版实现里这里 `import { pathToAccessor } from '@ddmc-ds/tokens/manifest'`，再拿算出来的
//    访问路径去 `vars` 对象上逐段取值。`pathToAccessor` 本身是纯字符串函数，但它跟
//    `loadTokenManifest()`（读本地文件系统的 node 专属函数，内部 `import { readFileSync } from
//    'node:fs'`）定义在同一个模块文件里——只要从这个模块 `import` 任何一个值（哪怕只用到
//    `pathToAccessor`），整个模块（含它顶层的 `node:fs` 引用）就会被打进产物。`tag.contract.ts`
//    经 `packages/ui/src/contracts.ts` 被打进浏览器可用的主入口，Vite 处理浏览器项目
//    （`vitest-browser-react` 目录测试、文档站）时会直接报 `Module "node:fs" has been
//    externalized for browser compatibility`。
//
// 2. 改用静态 JSON 导入（`@ddmc-ds/tokens/tokens.json`）避开第 1 点后，apps/docs 的构建体积冒烟
//    测试（`test/build-lazy.test.ts`）失败：完整清单（550+ 条，每条带中文名/说明/Figma 路径等）
//    有 300KB+，而这个文件是从 `contract/index.ts` 的 `export * from './token-ref.js'`
//    间接可达的——`contract/index.ts` 被几乎每个组件 import，文档站 Sidebar 等导航需要全部契约
//    的名单，等于把整份清单拖进了文档站首屏（apps/docs/src/data/tokens.ts 顶部注释早就为同样的
//    理由把完整清单限制在懒加载路由里，这里是同一个问题在契约层的重演）。改成只存
//    `{path,cssVar,type}` 三个字段的 `tokens-lite.json`（约 45KB）后体积测试仍然超阈值——
//    45KB 本身还是太大，且大多数字段（除了确实要校验的 color/gradient）根本用不上。
//
// 3. 最终方案：`tokens-lite.json` 按 `$type` 分组只存路径字符串（`{ byType: { color: [...],
//    gradient: [...], ... } }`，全量约 13KB），`cssVar` 不存——它可以从路径用
//    `cssVarFromPathSegments` 纯函数直接算出（与 `scripts/build.ts` 生成 `tokens.json` 里
//    `cssVar` 字段是同一份实现，见 `packages/tokens/test/build.test.ts` 的一致性测试）。这个
//    函数定义在 `@ddmc-ds/tokens/path-utils`（不是 `/manifest`）——那是专门拆出来的、不依赖
//    `node:fs` 的纯函数模块（第 1 点踩过的坑：从 `/manifest` 值导入任何东西都会连带其
//    `loadTokenManifest()` 的 `node:fs` 依赖），只有类型（`LiteTokenManifest`）可以放心从
//    `/manifest` 用 `import type` 取（编译期擦除，不产生运行时依赖）。
//
// 不违反依赖方向单向（tokens ← ui——ui 本来就依赖 tokens），不触发 `pnpm lint:tokens` 的
// TL_VALUES（那条规则只认「从 '@ddmc-ds/tokens' 具名导入 values」这一种写法，子路径
// `/tokens-lite.json`、`/manifest` 都不在它的扫描范围内，见 tools/token-lint/src/scan-ts.ts）。
//
// `with { type: 'json' }`：`tools/structure` 等用根 tsconfig（`module: "NodeNext"`）的包会传递
// 类型检查到这个文件（`tools/structure` 的测试 import `@ddmc-ds/ui/contracts`），NodeNext 模式下
// JSON 静态导入必须带这个 import attribute，否则报 TS1543；Vite（浏览器）与 tsx（node 脚本）都识别
// 这个语法，不影响本包自己用 Bundler 模式的正常使用。
import tokensLiteJson from '@ddmc-ds/tokens/tokens-lite.json' with { type: 'json' }
import type { LiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { cssVarFromPathSegments } from '@ddmc-ds/tokens/path-utils'
import { z } from 'zod'

const manifest = tokensLiteJson as unknown as LiteTokenManifest
const pathsByType = new Map<string, Set<string>>(Object.entries(manifest.byType).map(([type, paths]) => [type, new Set(paths)]))

export type TokenValueKind = 'color' | 'gradient'

const KIND_LABEL: Record<TokenValueKind, string> = { color: '颜色', gradient: '渐变' }

function isTokenOfKind(path: string, kind: TokenValueKind): boolean {
  return pathsByType.get(kind)?.has(path) ?? false
}

/**
 * 生成一个「设计变量路径」zod 校验：只接受清单里真实存在、且 `$type` 与 `kind` 匹配的路径
 * （如 `kind: 'color'` 时，渐变/尺寸/字体等其它类型的路径都会被拒绝），不接受任意字符串。
 * 供 Tag 等组件契约的自定义色调/渐变字段使用（裁决 2 第 3 条）。
 */
export function tokenPathSchema(kind: TokenValueKind) {
  return z.string().refine((path) => isTokenOfKind(path, kind), `不是已登记的${KIND_LABEL[kind]}类设计变量路径`)
}

/**
 * 把设计变量路径（如 `"color.brand.default"`、`"promo-bar.discount-bg"`）解析成对应的 CSS 变量
 * 引用字符串（如 `"var(--color-brand-default)"`），供组件在渲染时使用。CSS 变量名从路径用
 * `cssVarFromPathSegments` 直接算出，不查表（见上方模块注释）。调用前应已经过 `tokenPathSchema`
 * 校验；传入未登记的路径会抛中文错误，而不是静默返回垃圾值。
 */
export function resolveTokenVar(path: string): string {
  const exists = [...pathsByType.values()].some((set) => set.has(path))
  if (!exists) {
    throw new Error(`resolveTokenVar：设计变量路径 "${path}" 不存在于设计变量清单，请检查路径是否正确（是否已登记、拼写是否正确）`)
  }
  return `var(${cssVarFromPathSegments(path.split('.'))})`
}
