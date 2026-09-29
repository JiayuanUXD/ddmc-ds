// TL_UNKNOWN 用来判断"这个类名到底存不存在"的机制（阶段 3 任务 3，裁决 1/2）：
//
// 1. 用 `@tailwindcss/node` 的 `__unstable__loadDesignSystem` 以本设计系统的主题入口
//    `@ddmc-ds/ui/styles.css` 为源（它 `@import 'tailwindcss'` 加上
//    `@ddmc-ds/tokens/{theme,tokens}.css`），编译出一份 Tailwind `DesignSystem`；
//    `designSystem.candidatesToCss(classes)` 对每个候选类名尝试生成 CSS，生成不出内容的
//    （数组对应位置是 `null`）就是"不认识"的类——覆盖核心 Tailwind 工具类，也覆盖本仓库自己在
//    `packages/tokens` 里用 `@theme`/`@utility` 注册的主题工具类（如 `text-primary`、
//    `rounded-card`）。变体前缀（`hover:` 等）、`!important`（前后皆可）、`/` 透明度修饰符都是
//    整段候选原样交给这个函数处理，不用自己剥离——Tailwind 自己知道怎么解析变体。
// 2. 项目自己 CSS 里定义的类选择器也算"已知"（裁决 2 第一条）：`packages/*/src/**/*.css`、
//    `apps/*/src/**/*.css` 里出现的每一个类选择器（如 `.ddmc-sheet`、`.docs-prose`）——覆盖
//    antd-mobile 封装组件包装层作用域的类（`sheet.css`/`toast.css`）与文档站排版类
//    （`apps/docs/src/styles/*.css`）。第三方前缀（如 antd-mobile 内部自己用的 `adm-`）如果真的在源码里以字符串
//    字面量形式出现、又没有对应的项目 CSS 选择器，才登记进配置的 `knownClassPrefixes`
//    （每条都要写中文理由，见 exemptions.json）——裁决 2 第二条；不做其它任何形式的豁免。
//
// 加载一次，整个检查运行期间复用（裁决 1 最后一条）：`loadKnownClasses` 是唯一入口，
// `lint.ts` 在整个 `lint()` 调用开始时只 await 一次，把结果传给每个文件的 `scanTs`。
//
// 版本钉死（阶段 3 修复轮 Track D，final-review.md minor："TL_UNKNOWN relies on the unstable
// __unstable__loadDesignSystem with a caret range"）：`package.json` 里 `@tailwindcss/node` 从
// `^4.3.3` 改成不带插入符的精确版本 `4.3.3`。`__unstable__loadDesignSystem` 是 Tailwind 自己在名字
// 里标注的不稳定/实验性 API，没有 semver 承诺——一次普通的 patch/minor 升级就可能悄悄改变它的签名、
// 返回值形状，甚至直接改名/移除，而 `^4.3.3` 允许 `pnpm install` 在任何时候静默换到这样一个新版本，
// 届时 TL_UNKNOWN 要么在 CI 里毫无预警地开始报错，要么更糟——`candidatesToCss` 的行为变了却没有
// 报错，`pnpm lint:tokens` 悄悄漏检。钉死精确版本后，升级这个依赖必须是一次刻意的、单独走查过
// `__unstable__loadDesignSystem` 行为有没有变的操作，不会随其它依赖升级顺带发生。
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { __unstable__loadDesignSystem } from '@tailwindcss/node'
import { globSync } from 'tinyglobby'
import type { LintConfig } from './config.js'

export interface KnownClasses {
  /** token 是否算已知（Tailwind 能生成样式、或是项目自有 CSS 类、或匹配配置的已知前缀）。
   * 传入的 token 是完整候选（可能带变体前缀/!important/透明度修饰符），不要求调用方剥离。 */
  isKnown(token: string): boolean
}

/** 项目自己 CSS 文件里出现的类选择器：只看每条规则紧挨在 `{` 前面的那一段文本（选择器列表，
 * 或 `@media`/`@font-face` 这类 at-rule 的前导——`^\s*@` 开头的直接跳过，不是类选择器），
 * 不看声明体、注释——先把 `/* ... *\/` 注释整体抹掉（否则像 toast.css 顶部注释里出现的
 * "Toast.tsx"、sheet.css 引用的字体文件名 "DdmcSans-Medium.otf" 这类文本，`.` 后面恰好也跟着
 * 字母，会被误当成类名）。`.a.b`、`.a .b`、`.a:hover`、`.a[data-x="1.5"]` 都能在选择器段里正确
 * 切出各自的类名（`.` 后允许的字符集本身就不含空白、冒号、方括号等选择器分隔符）。 */
function classSelectorsIn(cssText: string): string[] {
  const noComments = cssText.replace(/\/\*[\s\S]*?\*\//g, ' ')
  const found: string[] = []
  const classRe = /\.(-?[A-Za-z_][\w-]*)/g
  for (const m of noComments.matchAll(/([^{}]*)\{/g)) {
    const selectorOrAtRule = m[1]!
    if (/^\s*@/.test(selectorOrAtRule)) continue
    for (const cm of selectorOrAtRule.matchAll(classRe)) found.push(cm[1]!)
  }
  return found
}

function collectProjectClasses(root: string): Set<string> {
  const classes = new Set<string>()
  const files = globSync(['packages/*/src/**/*.css', 'apps/*/src/**/*.css'], { cwd: root })
  for (const file of files) {
    const text = readFileSync(join(root, file), 'utf8')
    for (const cls of classSelectorsIn(text)) classes.add(cls)
  }
  return classes
}

/**
 * 加载一份可以判断"类名是否已知"的 KnownClasses；`packages/ui/src/styles.css`（主题入口）在
 * `root` 下不存在时返回 null——与 `config.ts` 的 `loadPrimitives`/`loadAppTier` 对"清单缺失"
 * 的处理方式一致（阶段 0/尚未搭好 ui 包时，或测试用的临时仓库夹具没有真实 ui 包时，优雅跳过
 * 这条检查而不是报错；调用方按 null 决定要不要启用 TL_UNKNOWN）。
 */
export async function loadKnownClasses(root: string, cfg: LintConfig): Promise<KnownClasses | null> {
  const stylesPath = join(root, 'packages/ui/src/styles.css')
  if (!existsSync(stylesPath)) return null

  const css = readFileSync(stylesPath, 'utf8')
  const designSystem = await __unstable__loadDesignSystem(css, { base: dirname(stylesPath) })

  const projectClasses = collectProjectClasses(root)
  const prefixes = cfg.knownClassPrefixes

  return {
    isKnown(token: string): boolean {
      if (token === '') return false
      if (projectClasses.has(token)) return true
      if (prefixes.some((p) => token.startsWith(p.prefix))) return true
      return designSystem.candidatesToCss([token])[0] !== null
    },
  }
}
