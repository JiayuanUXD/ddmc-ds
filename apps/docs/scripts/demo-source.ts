// 示例代码截取（方案 §5.2「示例代码」）：构建时用 TypeScript 编译器 API 找到 <kebab>.demos.tsx 里的
// `export const demos = [...]` 数组字面量，按每个元素的 name 截取它 render 的源码文本，去掉公共缩进，
// 交给组件详情页的「代码」区。截取不到时抛中文错误，不静默返回空（方案 §13）。
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import type { Plugin } from 'vite'

export interface DemoSource {
  name: string
  label: string
  code: string
}

export const DEMO_SOURCE_QUERY = 'demo-source'

function propertyKey(prop: ts.ObjectLiteralElementLike): string | undefined {
  const name = prop.name
  if (name && (ts.isIdentifier(name) || ts.isStringLiteral(name))) return name.text
  return undefined
}

function stringProperty(obj: ts.ObjectLiteralExpression, key: string, where: string): string {
  const prop = obj.properties.find((p) => propertyKey(p) === key)
  if (prop && ts.isPropertyAssignment(prop) && (ts.isStringLiteral(prop.initializer) || ts.isNoSubstitutionTemplateLiteral(prop.initializer))) {
    return prop.initializer.text
  }
  throw new Error(`${where}：缺少字符串字面量形式的 ${key}，无法截取示例代码`)
}

function unwrapParens(node: ts.Expression): ts.Expression {
  let current = node
  while (ts.isParenthesizedExpression(current)) current = current.expression
  return current
}

function blockText(block: ts.Block, sf: ts.SourceFile): string {
  return block.statements
    .map((s) => s.getFullText(sf))
    .join('')
    .replace(/^\s*\n/, '')
}

function renderText(obj: ts.ObjectLiteralExpression, sf: ts.SourceFile, where: string): string {
  const prop = obj.properties.find((p) => propertyKey(p) === 'render')
  if (prop && ts.isMethodDeclaration(prop) && prop.body) return blockText(prop.body, sf)
  if (prop && ts.isPropertyAssignment(prop)) {
    const init = prop.initializer
    if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
      return ts.isBlock(init.body) ? blockText(init.body, sf) : unwrapParens(init.body).getText(sf)
    }
  }
  throw new Error(`${where}：render 不是函数，无法截取示例代码`)
}

/** 去掉公共缩进：第一行单独 trimStart（getText 不带前导空白），其余非空行减去它们之间最小的缩进 */
export function dedent(code: string): string {
  const lines = code.replace(/\s+$/, '').split('\n')
  const indentOf = (line: string) => line.length - line.trimStart().length
  const indents = lines
    .slice(1)
    .filter((line) => line.trim() !== '')
    .map(indentOf)
  const common = indents.length === 0 ? 0 : Math.min(...indents)
  return [lines[0]!.trimStart(), ...lines.slice(1).map((line) => line.slice(Math.min(common, indentOf(line))))].join('\n')
}

export function extractDemoSources(fileText: string, fileName: string): DemoSource[] {
  const sf = ts.createSourceFile(fileName, fileText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let demos: ts.ArrayLiteralExpression | undefined
  for (const statement of sf.statements) {
    if (!ts.isVariableStatement(statement)) continue
    if (!statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue
    for (const decl of statement.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.name.text === 'demos' && decl.initializer) {
        const init = unwrapParens(decl.initializer)
        if (ts.isArrayLiteralExpression(init)) demos = init
      }
    }
  }
  if (!demos) throw new Error(`${fileName}：没有找到 export const demos = [...] 数组字面量`)
  return demos.elements.map((element, index) => {
    const where = `${fileName} 的 demos[${index}]`
    if (!ts.isObjectLiteralExpression(element)) throw new Error(`${where} 不是对象字面量，无法截取示例代码`)
    return {
      name: stringProperty(element, 'name', where),
      label: stringProperty(element, 'label', where),
      code: dedent(renderText(element, sf, where)),
    }
  })
}

/** `import.meta.glob('…/*.demos.tsx', { query: '?demo-source' })` 命中的模块，由这里直接返回
 * `export default { 示例名: 代码 }`，不经过 TSX 编译，也不会把组件实现打进这个模块。 */
export function demoSourcePlugin(): Plugin {
  return {
    name: 'ddmc-docs-demo-source',
    enforce: 'pre',
    load(id) {
      const queryIndex = id.indexOf('?')
      if (queryIndex === -1) return
      if (!new URLSearchParams(id.slice(queryIndex + 1)).has(DEMO_SOURCE_QUERY)) return
      const file = id.slice(0, queryIndex)
      const demos = extractDemoSources(readFileSync(file, 'utf8'), file)
      return `export default ${JSON.stringify(Object.fromEntries(demos.map((d) => [d.name, d.code])))}\n`
    },
  }
}
