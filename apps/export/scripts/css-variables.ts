// 导出页只内联用到的 CSS 变量（组件暗黑模式 D5，主会话补充说明 .superpowers/sdd/dark-mode/D5-notes.md 裁定 3，来自 D2 评审建议；D5 评审 I1 补了按路径解析的变量）。
//
// 单文件导出把 @ddmc-ds/ui/styles.css 整份内联进来，其中 tokens.css 有浅色 :root、深色、跟随系统、显式浅色四块，每块都是整套设计变量；暗黑模式
// 让每页多了几 KB，首页离预算（2253 KB）只剩二十几 KB。这里在构建出单文件 HTML 之后，把没用到的自定义属性声明删掉：
// - 用到的变量 = 产物里实际出现的，三种来源：
//   1. CSS 里自定义属性声明以外的地方（普通属性的取值、@property 等 at 规则的开头）出现的 --名字；
//   2. JS 里出现的 --名字（vars 映射里的 var(--x) 字符串——vars 里实际被引用到的路径都以这种形式出现、getPropertyValue 读的、行内样式写的）；
//   3. JS 里出现的设计变量路径（语法与页面配置校验同一个 TOKEN_PATH_SYNTAX），按 resolveTokenVar 同一个换算（cssVarFromPathSegments）得到的变量名
//      （D5 评审 I1）：组件运行时会按路径拼变量名——packages/ui/src/contract/token-ref.ts 的 resolveTokenVar，Tag 的 tone、gradient 就这样取色
//      （提单页订单商品、价格明细的标签），路径来自组件源码与页面配置（包括 AI 生成的页面），产物里只有路径字符串、没有 var(--x)；
//   再加上这些变量的声明里引用的变量，一层层找下去；
// - 其余的自定义属性声明（每一块里的每一处）删掉，规则本身留着（空规则也不删，不改选择器与层叠顺序）。
// 第 3 条按字面认：运行时用别的写法拼出来的变量名（比如 '--' + name）认不出来；以后加这类写法，要么也写成设计变量路径、要么在这里加一种来源，
// 并在 apps/export/test/export.test.ts 里加守卫（现有的守卫：提单页订单商品与价格明细标签的 tone 用到的变量，模拟 vars 映射被摇树之后仍要留下）。
// 收益有限：每页的 JS 都带着整份 vars 映射（约 800 个 var(--x) 字符串，包括文档站的 docs.*），按「产物里出现的」收集，几乎每个变量都算用到，
// 实测每页只删掉 29–30 个没用到的声明（1,297–1,615 字节，多是 antd-mobile 的 --adm-*；D5 评审修复后的数，见导出时 CLI 打印的「删掉没用到的 CSS 变量声明」）；
// 以后让 vars 能按属性摇树，这里才省得多。
//
// 扫描自己写：CSS 是 Tailwind 与 Vite 压缩过的产物，要认得出引号、括号、注释里的分号与花括号（url("data:…;…") 里的分号不能结束声明）。
import { cssVarFromPathSegments, TOKEN_PATH_SYNTAX } from '@ddmc-ds/tokens/path-utils'

/** 一处自定义属性声明：名字、取值（去掉首尾空白）、在 CSS 里的起止（end 含结尾的分号；声明在规则最后、没有分号时停在右花括号之前） */
export interface CustomPropertyDeclaration {
  name: string
  value: string
  start: number
  end: number
}

const isIdentChar = (c: string) => /[\w-]/.test(c) || c.charCodeAt(0) > 127

/** 跳过从 i 开始的字符串（引号开头），返回字符串之后的下标 */
function skipString(css: string, i: number): number {
  const quote = css[i]
  let j = i + 1
  while (j < css.length && css[j] !== quote) j += css[j] === '\\' ? 2 : 1
  return j + 1
}

/** 跳过从 i 开始的注释，返回注释之后的下标 */
function skipComment(css: string, i: number): number {
  const end = css.indexOf('*/', i + 2)
  return end < 0 ? css.length : end + 2
}

/** CSS 里全部自定义属性声明（规则里、嵌套的 at 规则里都算；@property --x 这类 at 规则开头的名字不算声明） */
export function customPropertyDeclarations(css: string): CustomPropertyDeclaration[] {
  const out: CustomPropertyDeclaration[] = []
  // 声明只能出现在 { ; } 之后（中间可以有空白）
  let atDeclarationStart = false
  let i = 0
  while (i < css.length) {
    const c = css[i]!
    if (c === '/' && css[i + 1] === '*') {
      i = skipComment(css, i)
      continue
    }
    if (c === '"' || c === "'") {
      i = skipString(css, i)
      atDeclarationStart = false
      continue
    }
    if (c === '{' || c === ';' || c === '}') {
      atDeclarationStart = true
      i++
      continue
    }
    if (/\s/.test(c)) {
      i++
      continue
    }
    if (atDeclarationStart && c === '-' && css[i + 1] === '-') {
      let j = i + 2
      while (j < css.length && (isIdentChar(css[j]!) || css[j] === '\\')) j += css[j] === '\\' ? 2 : 1
      let colon = j
      while (colon < css.length && /\s/.test(css[colon]!)) colon++
      if (css[colon] === ':') {
        // 取值一直到括号、花括号都配平时的分号或右花括号（引号、注释里的不算）
        let v = colon + 1
        let parens = 0
        let braces = 0
        while (v < css.length) {
          const d = css[v]!
          if (d === '"' || d === "'") {
            v = skipString(css, v)
            continue
          }
          if (d === '/' && css[v + 1] === '*') {
            v = skipComment(css, v)
            continue
          }
          if (d === '(' || d === '[') parens++
          else if (d === ')' || d === ']') parens--
          else if (d === '{') braces++
          else if (d === '}' && braces > 0) braces--
          else if (parens <= 0 && braces === 0 && (d === ';' || d === '}')) break
          v++
        }
        const end = css[v] === ';' ? v + 1 : v
        out.push({ name: css.slice(i, j), value: css.slice(colon + 1, v).trim(), start: i, end })
        i = end
        atDeclarationStart = css[v] === ';'
        continue
      }
    }
    atDeclarationStart = false
    i++
  }
  return out
}

const namesIn = (text: string) => text.match(/--[\w-]+/g) ?? []

/** TOKEN_PATH_SYNTAX 去掉首尾锚点、前后不能再接路径字符：在一段文字里找设计变量路径 */
const TOKEN_PATH_IN_TEXT = new RegExp(`(?<![\\w.-])${TOKEN_PATH_SYNTAX.source.slice(1, -1)}(?![\\w-])`, 'g')

/** JS 里出现的设计变量路径，按 resolveTokenVar 同一个换算（cssVarFromPathSegments）得到的变量名（去重）。认路径只看语法：
 * 说明文字里提到的路径、对象属性链也会被认出来，多算的只会多留几个声明，不会删错 */
export function tokenPathVariables(js: string): string[] {
  return [...new Set((js.match(TOKEN_PATH_IN_TEXT) ?? []).map((path) => cssVarFromPathSegments(path.split('.'))))]
}

/** 用到的变量：几段 CSS 里声明以外出现的名字、JS 里出现的名字与设计变量路径换算出的名字，再加上它们的声明里引用的（一层层找下去） */
function usedCustomProperties(cssList: string[], js: string): Set<string> {
  const valuesByName = new Map<string, string[]>()
  const roots = new Set([...namesIn(js), ...tokenPathVariables(js)])
  for (const css of cssList) {
    let last = 0
    for (const d of customPropertyDeclarations(css)) {
      for (const name of namesIn(css.slice(last, d.start))) roots.add(name)
      last = d.end
      valuesByName.set(d.name, [...(valuesByName.get(d.name) ?? []), d.value])
    }
    for (const name of namesIn(css.slice(last))) roots.add(name)
  }
  const used = new Set<string>()
  const stack = [...roots]
  while (stack.length > 0) {
    const name = stack.pop()!
    if (used.has(name)) continue
    used.add(name)
    for (const value of valuesByName.get(name) ?? []) stack.push(...namesIn(value))
  }
  return used
}

/** 删掉不在 used 里的自定义属性声明，返回新的 CSS 与删掉的名字 */
function removeDeclarations(css: string, used: Set<string>): { css: string; removed: string[] } {
  let out = ''
  let last = 0
  const removed = new Set<string>()
  for (const d of customPropertyDeclarations(css)) {
    if (used.has(d.name)) continue
    out += css.slice(last, d.start)
    last = d.end
    removed.add(d.name)
  }
  return { css: out + css.slice(last), removed: [...removed] }
}

/** 一段 CSS（加上同一页的 JS）：删掉没用到的自定义属性声明 */
export function pruneUnusedCustomProperties(css: string, js: string): { css: string; removed: string[]; removedBytes: number } {
  const result = removeDeclarations(css, usedCustomProperties([css], js))
  return { ...result, removedBytes: Buffer.byteLength(css) - Buffer.byteLength(result.css) }
}

/** 单文件 HTML 上的结果：原来声明过的、原来就悬空的（var() 引用了却没有声明，带后备值的），JS 里设计变量路径换算出的变量名，删掉的名字与字节数 */
export interface CssVariableReport {
  declaredBefore: string[]
  danglingBefore: string[]
  tokenPathVariables: string[]
  removed: string[]
  removedBytes: number
}

const STYLE = /(<style[^>]*>)([\s\S]*?)(<\/style>)/g
const SCRIPT = /<script[^>]*>([\s\S]*?)<\/script>/g

/** 单文件 HTML：按全部 <style> 与 <script> 判断用到哪些变量，删掉每段 <style> 里没用到的声明 */
export function pruneHtmlCustomProperties(html: string): { html: string; report: CssVariableReport } {
  const styles = [...html.matchAll(STYLE)].map((m) => m[2]!)
  const js = [...html.matchAll(SCRIPT)].map((m) => m[1]!).join('\n')
  const declaredBefore = new Set(styles.flatMap((css) => customPropertyDeclarations(css).map((d) => d.name)))
  const referencedBefore = new Set(styles.flatMap((css) => [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]!)))
  const used = usedCustomProperties(styles, js)
  const removed = new Set<string>()
  const pruned = html.replace(STYLE, (_match, open: string, css: string, close: string) => {
    const result = removeDeclarations(css, used)
    for (const name of result.removed) removed.add(name)
    return `${open}${result.css}${close}`
  })
  return {
    html: pruned,
    report: {
      declaredBefore: [...declaredBefore].sort(),
      danglingBefore: [...referencedBefore].filter((name) => !declaredBefore.has(name)).sort(),
      tokenPathVariables: tokenPathVariables(js).sort(),
      removed: [...removed].sort(),
      removedBytes: Buffer.byteLength(html) - Buffer.byteLength(pruned),
    },
  }
}
