import { accessorRefPattern } from '@ddmc-ds/tokens/manifest'
import ts from 'typescript'
import {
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

export function scanTs(
  file: string,
  text: string,
  cfg: LintConfig,
  primitives: Set<string> | null,
  appTier: AppTierInfo | null = null,
  deprecated: DeprecatedInfo | null = null,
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

  // TL_VALUES（阶段 2 任务 4 需求 3）：从 '@ddmc-ds/tokens' 具名导入 values（含改名导入）。
  // 是否允许由调用方（lint.ts）按文件路径是否落在白名单里决定，这里只负责识别、无条件报告——
  // 与 TL_PRIMITIVE/TL_APP 的"检测在 scanTs 里，是否生效交给外层"是同一个分工。
  const visitImports = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier) && node.moduleSpecifier.text === TOKENS_PACKAGE_SPECIFIER) {
      const namedBindings = node.importClause?.namedBindings
      if (namedBindings && ts.isNamedImports(namedBindings)) {
        for (const spec of namedBindings.elements) {
          if ((spec.propertyName ?? spec.name).text === 'values') report(spec, 'TL_VALUES', 'values')
        }
      }
    }
    ts.forEachChild(node, visitImports)
  }
  visitImports(sf)

  return out
}
