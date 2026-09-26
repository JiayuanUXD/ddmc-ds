import { accessorRefPattern } from '@ddmc-ds/tokens/manifest'
import ts from 'typescript'
import {
  boundedTokens,
  deprecatedText,
  extractUtilityTokens,
  findArbitrary,
  findBare,
  findColor,
  findLength,
  findVarRefs,
  isWholeLength,
  MESSAGES,
  type RuleId,
  type Violation,
} from './checks.js'
import type { AppTierInfo, DeprecatedInfo, LintConfig } from './config.js'
import type { KnownClasses } from './known-classes.js'

/** '@ddmc-ds/tokens' 具名导出的 values 是原始取值（阶段 2 任务 4 需求 3）：只精确匹配这一个
 * 包说明符，不含 '@ddmc-ds/tokens/manifest'、'@ddmc-ds/tokens/tokens.json' 这些子路径导入
 * ——那些是清单/CSS 产物，不受 TL_VALUES 约束。 */
const TOKENS_PACKAGE_SPECIFIER = '@ddmc-ds/tokens'

const COLOR_PROPS = new Set([
  'color', 'background', 'backgroundColor', 'borderColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor',
  'borderLeftColor', 'outlineColor', 'fill', 'stroke', 'caretColor', 'textDecorationColor', 'boxShadow', 'textShadow',
])

/** styles、cardStyles、buttonStyle 之类：一个专门用来放样式的对象 */
const STYLE_VAR_NAME = /^styles?$|Styles?$/

function propName(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text
  return null
}

const isCssPropertiesType = (type: ts.TypeNode, sf: ts.SourceFile): boolean => /\bCSSProperties\b/.test(type.getText(sf))

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * `vars.docs.sidebarWidth` / `vars['docs'].sidebarWidth` 这类属性访问链引用了 app 级别设计变量
 * （阶段 2 任务 4 需求 1）。与原始值不同，app 级别变量没有被排除在 `@ddmc-ds/tokens` 的 `vars` 树
 * 之外，只靠扫 `var(--docs-…)` 这种 CSS 变量文本抓不住这种写法——这里直接在整份源码文本上找
 * `vars.<段名>`/`vars['<段名>']` 这个模式，不需要走 AST（能不能被判定成"确实是从 @ddmc-ds/tokens
 * 导入的那个 vars"不做类型级别的精确分析，与 packages/page/scripts/manifest.ts 的
 * extractVarsPaths 同样是字符串层面的匹配，足够覆盖真实写法、又不需要类型检查器）。
 */
function findAppSegmentRefs(text: string, segments: Set<string>): { index: number; match: string }[] {
  if (segments.size === 0) return []
  const alts = [...segments].map(escapeRegExp).join('|')
  const re = new RegExp(`\\bvars(?:\\.(?:${alts})\\b|\\[(['"])(?:${alts})\\1\\])`, 'g')
  const out: { index: number; match: string }[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.push({ index: m.index, match: m[0] })
  return out
}

// ── TL_UNKNOWN：找出"拼 className 的字符串在哪"（阶段 3 任务 3）──────────────────────
// 覆盖需求列出的三类容器（className 字面量、clsx/数组拼接里的字符串字面量），加上实际代码库里
// 真实出现的其它几种同一件事的写法：三元/逻辑与/空值合并的分支、对象字面量当查表用（属性值
// 递归当类名表达式）、变量名/属性键/函数名本身以 Class、ClassName 结尾（如 wrapClassName、
// SizeSpec.textClass、react-router NavLink 的 `className` 函数 prop）。不做跨语句的数据流
// 追踪——碰到不认识的形状（标识符、属性访问、其它函数调用）就停止，找不到字符串就是找不到，
// 不会因为"猜错"而误报不相关的字符串（比如 icon 的 name、aria-label、普通文案）。

/** token 名以 `className`（不区分大小写）或 `class` 结尾——变量名、属性键、函数名、
 * JSX 属性名命中这条，就把它的值/返回值当"类名表达式"递归检查。 */
function looksLikeClassName(name: string): boolean {
  // 复数形式（sizeClasses、itemClassNames）同样算：新组件常用这种写法存放按尺寸/状态查表的类名
  return /(classnames?|class|classes)$/.test(name.toLowerCase())
}

/** 命中一个类名 token 时的回调：node 是该 token 所在的字符串/模板字面量节点，
 * indexInNodeText 是 token 在 node.text 里的字符下标（配合 node 换算成源码绝对位置）。 */
type ClassTokenSink = (token: string, node: ts.Node, indexInNodeText: number) => void

/** node.text 是字符串/模板字面量节点的解码后文本；按 leftIsEdge/rightIsEdge 找出"完全被空白或
 * 字符串边界包住"的 token（裁决 3，见 checks.ts 的 boundedTokens），逐个回调 sink，
 * 并把每个 token 在 text 里的下标一并算出来（用游标顺序查找，避免同一文本里重复子串定位到
 * 前一个 token 的位置）。 */
function emitBoundedTokens(node: ts.Node, text: string, leftIsEdge: boolean, rightIsEdge: boolean, sink: ClassTokenSink): void {
  let cursor = 0
  for (const token of boundedTokens(text, leftIsEdge, rightIsEdge)) {
    const idx = text.indexOf(token, cursor)
    sink(token, node, idx)
    cursor = idx + token.length
  }
}

/**
 * 沿着"拼 className"已知的表达式形状递归找字符串/模板片段：
 * - 字符串/无插值模板字面量：两端都是真实字符串边界；
 * - 模板表达式：head 左边界是真实边界、右边界紧贴插值；中间的 span 两边都紧贴插值；
 *   最后一个 span 右边界是真实边界（TemplateTail 收在闭合反引号）；
 * - 三元表达式：两个分支都递归；
 * - `&&`/`||`/`??`：只递归右侧（左侧是条件，不是拼进 className 的内容）；
 * - 数组字面量：每个元素递归（对应"数组拼接"，如 `[a, b].filter(Boolean).join(' ')`）；
 * - 对象字面量：当查表用，每个属性的值递归（如 `SIZE_CLASS`/`VARIANT_CLASS` 这类
 *   `Record<Key, string>`）；
 * - `.join(...)`/`.filter(...)` 链：解开链条，递归被调用的对象，找到底层的数组字面量；
 * - `clsx(...)`/`classNames(...)`/`cn(...)`：每个参数递归（对应"clsx"）；
 * - 括号/`as`/`satisfies`/`!` 非空断言：直接透传里面的表达式。
 * 其它形状（标识符、属性/下标访问、其它函数调用）不认识，停在这里——不做跨语句的数据流追踪。
 */
function walkClassExpr(expr: ts.Expression, sink: ClassTokenSink): void {
  if (ts.isParenthesizedExpression(expr) || ts.isAsExpression(expr) || ts.isSatisfiesExpression(expr) || ts.isNonNullExpression(expr)) {
    walkClassExpr(expr.expression, sink)
    return
  }
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
    emitBoundedTokens(expr, expr.text, true, true, sink)
    return
  }
  if (ts.isTemplateExpression(expr)) {
    emitBoundedTokens(expr.head, expr.head.text, true, false, sink)
    expr.templateSpans.forEach((span, i) => {
      const isLast = i === expr.templateSpans.length - 1
      emitBoundedTokens(span.literal, span.literal.text, false, isLast, sink)
    })
    return
  }
  if (ts.isConditionalExpression(expr)) {
    walkClassExpr(expr.whenTrue, sink)
    walkClassExpr(expr.whenFalse, sink)
    return
  }
  if (ts.isBinaryExpression(expr)) {
    const op = expr.operatorToken.kind
    if (op === ts.SyntaxKind.AmpersandAmpersandToken || op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
      walkClassExpr(expr.right, sink)
    }
    return
  }
  if (ts.isArrayLiteralExpression(expr)) {
    for (const el of expr.elements) {
      if (!ts.isSpreadElement(el)) walkClassExpr(el, sink)
    }
    return
  }
  if (ts.isObjectLiteralExpression(expr)) {
    for (const prop of expr.properties) {
      if (ts.isPropertyAssignment(prop)) walkClassExpr(prop.initializer, sink)
    }
    return
  }
  if (ts.isCallExpression(expr)) {
    const callee = expr.expression
    if (ts.isPropertyAccessExpression(callee) && (callee.name.text === 'join' || callee.name.text === 'filter')) {
      walkClassExpr(callee.expression, sink)
      return
    }
    if (ts.isIdentifier(callee) && (callee.text === 'clsx' || callee.text === 'classNames' || callee.text === 'cn')) {
      for (const arg of expr.arguments) {
        if (!ts.isSpreadElement(arg)) walkClassExpr(arg, sink)
      }
    }
  }
}

/** 函数体（block 语句体或表达式体）里，作为"返回值"的表达式按类名表达式递归检查——用于
 * `function linkClassName({ isActive }) { return isActive ? 'a' : 'b' }` 这类写法
 * （react-router `NavLink` 的 `className` prop 可以是函数）。只找函数体直属的 return 语句，
 * 不深入嵌套的函数/箭头函数——嵌套函数体内如果也有类名相关的写法，会在外层遍历时按它自己的
 * 名字/上下文单独判断，不靠这里穿透。 */
function walkClassReturningBody(body: ts.Block | ts.Expression, sink: ClassTokenSink): void {
  if (!ts.isBlock(body)) {
    walkClassExpr(body, sink)
    return
  }
  const visitStmt = (node: ts.Node): void => {
    if (ts.isReturnStatement(node)) {
      if (node.expression) walkClassExpr(node.expression, sink)
      return
    }
    if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node)) return
    ts.forEachChild(node, visitStmt)
  }
  ts.forEachChild(body, visitStmt)
}

/** 一个"类名根"（JSX 属性/变量声明/属性赋值，名字命中 looksLikeClassName）对应的值：
 * 函数（箭头函数/函数表达式）按返回值处理，否则直接当类名表达式递归。 */
function walkClassNamedValue(value: ts.Expression | undefined, sink: ClassTokenSink): void {
  if (!value) return
  if (ts.isArrowFunction(value) || ts.isFunctionExpression(value)) walkClassReturningBody(value.body, sink)
  else walkClassExpr(value, sink)
}

/**
 * 在整份源码里找"类名根"并逐个展开（阶段 3 任务 3 需求 1）：
 * - JSX 属性名命中（`className`、`bodyClassName` 这类以 ClassName 结尾的透传 prop）；
 * - 变量声明名命中（`wrapClassName`、`SIZE_CLASS` 这类）；
 * - 对象属性键命中（`SizeSpec.textClass` 这类，不要求外层变量名也命中）；
 * - 函数声明名命中且有函数体（`function linkClassName(...) { ... }`）。
 * 每找到一个根就展开一次，然后照常 `forEachChild` 继续找嵌套的根——不因为已经处理过外层就跳过
 * 内部，也不因为在别的根内部就跳过自己（重复展开导致的重复报告交给调用方按位置去重，见 scanTs）。
 */
function collectClassNameRoots(sf: ts.SourceFile, sink: ClassTokenSink): void {
  const visit = (node: ts.Node): void => {
    if (ts.isJsxAttribute(node) && looksLikeClassName(node.name.getText(sf))) {
      const init = node.initializer
      if (init) {
        if (ts.isStringLiteral(init)) walkClassExpr(init, sink)
        else if (ts.isJsxExpression(init) && init.expression) walkClassExpr(init.expression, sink)
      }
    } else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && looksLikeClassName(node.name.text)) {
      walkClassNamedValue(node.initializer, sink)
    } else if (ts.isPropertyAssignment(node) && looksLikeClassName(propName(node.name) ?? '')) {
      walkClassNamedValue(node.initializer, sink)
    } else if (ts.isFunctionDeclaration(node) && node.name && looksLikeClassName(node.name.text) && node.body) {
      walkClassReturningBody(node.body, sink)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
}

export function scanTs(
  file: string,
  text: string,
  cfg: LintConfig,
  primitives: Set<string> | null,
  appTier: AppTierInfo | null = null,
  deprecated: DeprecatedInfo | null = null,
  knownClasses: KnownClasses | null = null,
): Violation[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const out: Violation[] = []
  const allowed = new Set(cfg.allowedValues)
  const unitless = new Set(cfg.unitlessProperties)

  const reportAt = (pos: number, rule: RuleId, snippet: string): void => {
    const { line, character } = sf.getLineAndCharacterOfPosition(pos)
    out.push({ file, line: line + 1, column: character + 1, rule, message: MESSAGES[rule], text: snippet })
  }
  const report = (node: ts.Node, rule: RuleId, snippet: string): void => reportAt(node.getStart(sf), rule, snippet)

  const checkString = (node: ts.Node, value: string, inStyle: boolean, styleKey: string | null): void => {
    const trimmed = value.trim()
    if (trimmed === '' || allowed.has(trimmed)) return
    const arbitrary = findArbitrary(value)
    if (arbitrary) report(node, 'TL_ARBITRARY', arbitrary)
    const bare = findBare(value)
    if (bare) report(node, 'TL_BARE', bare)
    const color = findColor(value)
    if (color) report(node, 'TL_COLOR', color)
    else if (styleKey && COLOR_PROPS.has(styleKey) && !value.includes('var(')) report(node, 'TL_COLOR', trimmed)
    const length = findLength(value, cfg.allowPercentages)
    if (length && (inStyle || isWholeLength(trimmed))) report(node, 'TL_LENGTH', length)
    if (primitives) {
      for (const ref of findVarRefs(value)) if (primitives.has(ref)) report(node, 'TL_PRIMITIVE', ref)
    }
    if (appTier) {
      for (const ref of findVarRefs(value)) if (appTier.cssVars.has(ref)) report(node, 'TL_APP', ref)
    }
    if (deprecated) {
      for (const ref of findVarRefs(value)) {
        const m = deprecated.byCssVar.get(ref)
        if (m) report(node, 'TL_DEPRECATED', deprecatedText(ref, m.replacedBy))
      }
      for (const { token, utility } of extractUtilityTokens(value)) {
        const m = deprecated.byUtility.get(utility)
        if (m) report(node, 'TL_DEPRECATED', deprecatedText(token, m.replacedBy))
      }
    }
  }

  /**
   * 样式对象里任何非 0 的数字字面量都算写死数值——不再要求它是属性值的直接初始值，
   * 覆盖 `height: lg ? 48 : 36`、`width: w ?? 24`、`width: base + 4`、`marginTop: -(8)` 这类写法。
   * 数组下标（arr[0]）和函数调用的参数（Math.max(1, x)）不算。
   */
  const checkStyleNumber = (node: ts.NumericLiteral): void => {
    if (Number(node.text) === 0) return
    const parent: ts.Node = node.parent
    if (ts.isElementAccessExpression(parent) && parent.argumentExpression === node) return
    if (ts.isCallExpression(parent) && (parent.arguments as readonly ts.Node[]).includes(node)) return

    let cur: ts.Node = node
    while (cur.parent && !ts.isPropertyAssignment(cur.parent)) cur = cur.parent
    const enclosing = cur.parent
    if (!enclosing || !ts.isPropertyAssignment(enclosing)) return
    const key = propName(enclosing.name)
    if (!key || unitless.has(key)) return

    const underPrefixMinus = ts.isPrefixUnaryExpression(parent) && parent.operator === ts.SyntaxKind.MinusToken && parent.operand === node
    report(node, 'TL_LENGTH', underPrefixMinus ? `-${node.text}` : node.text)
  }

  /**
   * inStyle：当前节点是否处于样式上下文（决定数字字面量要不要按 checkStyleNumber 检查）。
   * returnIsStyle：当前节点是否处于「声明返回 CSSProperties 的函数」的函数体内——
   * 只用来在遇到 return 语句时，把它返回的表达式升级为样式上下文；函数体内其余局部变量不受影响。
   * 进入任意函数（含嵌套函数）时都会按这个函数自己的声明重新计算，不继承外层的 returnIsStyle。
   */
  const visit = (node: ts.Node, inStyle: boolean, returnIsStyle: boolean): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const parent = node.parent
      const isModuleSpecifier =
        ts.isImportDeclaration(parent) ||
        ts.isExportDeclaration(parent) ||
        ts.isExternalModuleReference(parent) ||
        (ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword)
      if (!isModuleSpecifier) {
        const key = inStyle && ts.isPropertyAssignment(parent) && parent.initializer === node ? propName(parent.name) : null
        checkString(node, node.text, inStyle, key)
      }
    } else if (ts.isTemplateExpression(node)) {
      checkString(node.head, node.head.text, inStyle, null)
      for (const span of node.templateSpans) checkString(span.literal, span.literal.text, inStyle, null)
    } else if (inStyle && ts.isNumericLiteral(node)) {
      checkStyleNumber(node)
    }

    let childStyle = inStyle
    let childReturnIsStyle = returnIsStyle
    if (ts.isJsxAttribute(node) && node.name.getText(sf) === 'style') childStyle = true
    else if (ts.isVariableDeclaration(node) && node.type && isCssPropertiesType(node.type, sf)) childStyle = true
    else if (ts.isSatisfiesExpression(node) && isCssPropertiesType(node.type, sf)) childStyle = true
    else if (ts.isAsExpression(node) && isCssPropertiesType(node.type, sf)) childStyle = true
    else if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      STYLE_VAR_NAME.test(node.name.text) &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    )
      childStyle = true
    else if (ts.isReturnStatement(node)) {
      // 只把「被 return 的表达式」升级为样式上下文，函数体里其余内容不受影响
      if (returnIsStyle) childStyle = true
    } else if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node)) {
      const declaresCssReturn = !!node.type && isCssPropertiesType(node.type, sf)
      childReturnIsStyle = declaresCssReturn
      // 箭头函数的表达式体（没有 { }）本身就是返回值，没有 return 语句可言，直接按样式处理
      if (declaresCssReturn && node.body && !ts.isBlock(node.body)) childStyle = true
    }
    ts.forEachChild(node, (child) => visit(child, childStyle, childReturnIsStyle))
  }

  visit(sf, false, false)

  if (appTier) {
    for (const ref of findAppSegmentRefs(text, appTier.segments)) reportAt(ref.index, 'TL_APP', ref.match)
  }

  // vars.<已弃用路径> 属性访问（阶段 2 任务 4 需求 2）：`vars.foo.bar` 是表达式而不是字符串字面量，
  // 上面基于字符串节点的 checkString 抓不住，跟 TL_APP 的 findAppSegmentRefs 一样在整份源码文本上
  // 找——区别是这里按每个已弃用变量各自完整的多段路径精确匹配，不是像 app 级别那样整段顶层分段
  // 都禁止（弃用只针对具体的叶子路径）。
  if (deprecated) {
    for (const [accessor, match] of deprecated.byAccessor) {
      for (const m of text.matchAll(accessorRefPattern(accessor))) {
        reportAt(m.index, 'TL_DEPRECATED', deprecatedText(m[0], match.replacedBy))
      }
    }
  }

  // TL_VALUES（阶段 2 任务 4 需求 3）：从 '@ddmc-ds/tokens' 把 values（原始取值）带进当前文件的
  // 三种写法都要抓住——是否允许由调用方（lint.ts）按文件路径是否落在白名单里决定，这里只负责
  // 识别、无条件报告，与 TL_PRIMITIVE/TL_APP 的"检测在 scanTs 里，是否生效交给外层"是同一个分工。
  // final-fix A6：原来只认具名导入（含改名）这一种形式，命名空间导入（import * as t，随后在别处
  // 用 t.values）与 re-export（export { values } from ...，含改名）都会绕过检查——命名空间导入
  // 绑定的名字要等真正被 `<名字>.values` 访问时才知道是不是在用原始取值，因此分两步：先在这一遍
  // import/export 声明的扫描里认出具名导入、re-export，顺带记下命名空间导入绑定的本地名字；
  // 命名空间用法命中与否要看全文件任意位置的属性访问，用第二遍单独的 AST 扫描（namespaceNames
  // 非空才扫，没有命名空间导入的文件不需要这一遍）。
  const namespaceNames = new Set<string>()
  const isTokensPackageSpecifier = (spec: ts.Expression | undefined): spec is ts.StringLiteral =>
    !!spec && ts.isStringLiteral(spec) && spec.text === TOKENS_PACKAGE_SPECIFIER
  const reportIfValues = (spec: ts.ImportSpecifier | ts.ExportSpecifier): void => {
    if ((spec.propertyName ?? spec.name).text === 'values') report(spec, 'TL_VALUES', 'values')
  }
  const visitImports = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && isTokensPackageSpecifier(node.moduleSpecifier)) {
      const namedBindings = node.importClause?.namedBindings
      if (namedBindings && ts.isNamedImports(namedBindings)) {
        for (const spec of namedBindings.elements) reportIfValues(spec)
      } else if (namedBindings && ts.isNamespaceImport(namedBindings)) {
        namespaceNames.add(namedBindings.name.text)
      }
    } else if (ts.isExportDeclaration(node) && isTokensPackageSpecifier(node.moduleSpecifier) && node.exportClause && ts.isNamedExports(node.exportClause)) {
      for (const spec of node.exportClause.elements) reportIfValues(spec)
    }
    ts.forEachChild(node, visitImports)
  }
  visitImports(sf)

  if (namespaceNames.size > 0) {
    const visitNamespaceUsage = (node: ts.Node): void => {
      if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && namespaceNames.has(node.expression.text) && node.name.text === 'values') {
        report(node, 'TL_VALUES', `${node.expression.text}.values`)
      }
      ts.forEachChild(node, visitNamespaceUsage)
    }
    visitNamespaceUsage(sf)
  }

  // TL_UNKNOWN（阶段 3 任务 3）：knownClasses 为 null 时（未加载 Tailwind 设计系统，或调用方
  // 明确不需要这条检查）完全跳过，与 TL_PRIMITIVE/TL_APP/TL_DEPRECATED 对"清单不存在"的处理
  // 方式一致。一个字符串字面量的同一个字符位置可能会被 collectClassNameRoots 展开两次（比如
  // 一个类名根的初始化表达式本身又是对象字面量，其中某个属性键自己也命中 looksLikeClassName），
  // 用 reportedPositions 按绝对源码位置去重，不管走了几条路径找到同一个 token，只报一次。
  if (knownClasses) {
    const reportedPositions = new Set<number>()
    const sink: ClassTokenSink = (token, node, indexInNodeText) => {
      if (knownClasses.isKnown(token)) return
      const pos = node.getStart(sf) + 1 + indexInNodeText
      if (reportedPositions.has(pos)) return
      reportedPositions.add(pos)
      reportAt(pos, 'TL_UNKNOWN', token)
    }
    collectClassNameRoots(sf, sink)
  }

  return out
}
