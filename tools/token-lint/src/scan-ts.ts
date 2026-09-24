import ts from 'typescript'
import { findArbitrary, findBare, findColor, findLength, findVarRefs, isWholeLength, MESSAGES, type RuleId, type Violation } from './checks.js'
import type { LintConfig } from './config.js'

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

export function scanTs(file: string, text: string, cfg: LintConfig, primitives: Set<string> | null): Violation[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const out: Violation[] = []
  const allowed = new Set(cfg.allowedValues)
  const unitless = new Set(cfg.unitlessProperties)

  const report = (node: ts.Node, rule: RuleId, snippet: string): void => {
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
    out.push({ file, line: line + 1, column: character + 1, rule, message: MESSAGES[rule], text: snippet })
  }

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

  const visit = (node: ts.Node, inStyle: boolean): void => {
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
    else if (
      (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      node.type &&
      isCssPropertiesType(node.type, sf)
    )
      childStyle = true
    ts.forEachChild(node, (child) => visit(child, childStyle))
  }

  visit(sf, false)
  return out
}
