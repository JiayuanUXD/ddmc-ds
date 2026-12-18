// 导出页用：把 `@ddmc-ds/tokens` 的整包 `vars` 拆成按顶层命名空间（`vars.<ns>`）独立导出，
// 让 Rollup 在单文件构建时摇掉本页未用到的设计变量命名空间。所有命名空间一视同仁，新增组件变量不用来这里登记。
// 优惠券（couponCard）再按字段拆分，避免首页只用会员色却带上全部券面变量。
//
// 这样 `css-variables.ts` 才能进一步把未用到的 `--*` 自定义属性声明从 `<style>` 中剪掉
// （此前因 JS 里保留整份 `vars` 映射，几乎所有 `--*` 都被判定为已引用）。
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { vars } from '@ddmc-ds/tokens'
import ts from 'typescript'
import type { Plugin } from 'vite'

const VAR_PREFIX = '__ddmc_var_'
const ALL_TOP_LEVEL_KEYS = new Set(Object.keys(vars))
// 这些命名空间再按字段拆：页面只用其中几个字段（`vars.couponCard.<字段>`）时，不带上整组。
const FIELD_SPLIT_KEYS = new Set(['couponCard'])
const fieldsOf = (key: string): Record<string, unknown> => (vars as unknown as Record<string, Record<string, unknown>>)[key] ?? {}
const TOKENS_ENTRY = resolve(fileURLToPath(new URL('../../../packages/tokens/dist/index.js', import.meta.url)))

interface TextEdit {
  start: number
  end: number
  replacement: string
}

function applyEdits(source: string, edits: TextEdit[]): string {
  const sorted = [...edits].sort((a, b) => b.start - a.start)
  let out = source
  for (const edit of sorted) {
    out = out.slice(0, edit.start) + edit.replacement + out.slice(edit.end)
  }
  return out
}

/**
 * 把设计变量入口里的 `export const vars = {…}` 改写成：每个命名空间一个具名导出，`vars` 只是把它们再拼起来。
 * 组件代码里的 `vars.<ns>` 由下面的 `rewriteVarsAccess` 改成直接引用具名导出，`vars` 没人引用时整个对象连同
 * 用不到的命名空间一起被摇掉；万一有整体用法（`Object.values(vars)`、`vars[name]`）没改写到，`vars` 里仍是全部
 * 命名空间，只是少省一点，不会缺变量。
 */
function rewriteTokensModule(): string {
  const raw = readFileSync(TOKENS_ENTRY, 'utf8')
  const sf = ts.createSourceFile(TOKENS_ENTRY, raw, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS)
  const edits: TextEdit[] = []
  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue
    for (const decl of stmt.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name) || decl.name.text !== 'vars' || !decl.initializer) continue
      const entries = Object.entries(vars as Record<string, unknown>)
      const lines = entries.flatMap(([key, value]) => {
        if (!FIELD_SPLIT_KEYS.has(key)) return [`export const ${VAR_PREFIX}${key} = ${JSON.stringify(value)};`]
        const fields = Object.entries(fieldsOf(key))
        return [
          ...fields.map(([field, entry]) => `export const ${VAR_PREFIX}${key}__${field} = ${JSON.stringify(entry)};`),
          // 整个命名空间与动态字段访问仍有完整对象；静态字段访问只保留对应导出。
          `export const ${VAR_PREFIX}${key} = {${fields.map(([field]) => `${JSON.stringify(field)}:${VAR_PREFIX}${key}__${field}`).join(',')}};`,
        ]
      })
      const composed = entries.map(([key]) => `${JSON.stringify(key)}: ${VAR_PREFIX}${key}`).join(', ')
      edits.push({ start: stmt.getStart(sf), end: stmt.getEnd(), replacement: [...lines, `export const vars = {${composed}};`].join('\n') })
    }
  }
  // 改写不到说明产物写法变了：直接中止，否则按页裁剪悄悄失效，首页会超预算
  if (edits.length === 0) throw new Error(`按页裁剪设计变量没有生效：在 ${TOKENS_ENTRY} 里找不到 export const vars`)
  return applyEdits(raw, edits)
}

function isPropertyNamePosition(node: ts.Identifier): boolean {
  const parent = node.parent
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return true
  if (ts.isPropertyAssignment(parent) && parent.name === node) return true
  if (ts.isShorthandPropertyAssignment(parent) && parent.name === node) return false
  if (ts.isBindingElement(parent) && parent.propertyName === node) return true
  if (ts.isMethodDeclaration(parent) && parent.name === node) return true
  return false
}

function hasShadowingDeclaration(sf: ts.SourceFile, localName: string, allowedImport: ts.ImportSpecifier): boolean {
  let shadowed = false
  const visit = (node: ts.Node): void => {
    if (shadowed) return
    if (node === allowedImport) return
    if (ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node)) {
      if (ts.isIdentifier(node.name) && node.name.text === localName) {
        shadowed = true
        return
      }
    } else if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && node.name?.text === localName) {
      shadowed = true
      return
    } else if (ts.isImportSpecifier(node) && node.name.text === localName) {
      shadowed = true
      return
    } else if (ts.isImportClause(node) && node.name?.text === localName) {
      shadowed = true
      return
    } else if (ts.isNamespaceImport(node) && node.name.text === localName) {
      shadowed = true
      return
    }
    ts.forEachChild(node, visit)
  }
  ts.forEachChild(sf, visit)
  return shadowed
}

export function rewriteVarsAccess(code: string, id: string): string | null {
  if (!code.includes('@ddmc-ds/tokens')) return null
  const sf = ts.createSourceFile(id, code, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS)

  let namedImports!: ts.NamedImports
  let varsImport: ts.ImportSpecifier | undefined
  for (const stmt of sf.statements) {
    if (!ts.isImportDeclaration(stmt)) continue
    if (!ts.isStringLiteral(stmt.moduleSpecifier) || stmt.moduleSpecifier.text !== '@ddmc-ds/tokens') continue
    const named = stmt.importClause?.namedBindings
    if (!named || !ts.isNamedImports(named)) continue
    for (const spec of named.elements) {
      const importedName = spec.propertyName?.text ?? spec.name.text
      if (importedName === 'vars') {
        namedImports = named
        varsImport = spec
        break
      }
    }
  }
  if (!varsImport) return null

  const localName = varsImport.name.text
  if (hasShadowingDeclaration(sf, localName, varsImport)) return null

  const usedKeys = new Set<string>()
  let usesWholeVars = false
  const edits: TextEdit[] = []

  const visit = (node: ts.Node): void => {
    if (node === varsImport) return
    if (ts.isIdentifier(node) && node.text === localName && !isPropertyNamePosition(node)) {
      const parent = node.parent
      if (ts.isPropertyAccessExpression(parent) && parent.expression === node) {
        const key = parent.name.text
        if (ALL_TOP_LEVEL_KEYS.has(key)) {
          const fieldAccess = parent.parent
          if (FIELD_SPLIT_KEYS.has(key) && ts.isPropertyAccessExpression(fieldAccess) && fieldAccess.expression === parent && Object.hasOwn(fieldsOf(key), fieldAccess.name.text)) {
            const fieldKey = `${key}__${fieldAccess.name.text}`
            usedKeys.add(fieldKey)
            edits.push({ start: fieldAccess.getStart(sf), end: fieldAccess.getEnd(), replacement: `${VAR_PREFIX}${fieldKey}` })
          } else {
            usedKeys.add(key)
            edits.push({ start: parent.getStart(sf), end: parent.getEnd(), replacement: `${VAR_PREFIX}${key}` })
          }
          return
        }
      }
      usesWholeVars = true
      return
    }
    ts.forEachChild(node, visit)
  }
  ts.forEachChild(sf, visit)
  if (usedKeys.size === 0) return null

  const otherSpecs = namedImports.elements
    .filter((spec) => spec !== varsImport)
    .map((spec) => spec.getText(sf))
  const importReplacements = [...usedKeys].sort().map((key) => `${VAR_PREFIX}${key}`)
  const allSpecs = [
    ...otherSpecs,
    ...(usesWholeVars ? [varsImport.getText(sf)] : []),
    ...importReplacements,
  ]
  edits.push({
    start: namedImports.getStart(sf),
    end: namedImports.getEnd(),
    replacement: `{ ${allSpecs.join(', ')} }`,
  })

  return applyEdits(code, edits)
}

/**
 * Vite 插件：在单文件导出构建期间把 `vars.<ns>` 改写为独立命名导出，
 * 使未用到的设计变量命名空间与 CSS 自定义属性可以被完整摇树裁剪。
 */
export function varsTreeShakePlugin(): Plugin {
  return {
    name: 'ddmc-vars-treeshake',
    load(id) {
      const cleanId = id.split('?')[0]
      if (cleanId === TOKENS_ENTRY) return rewriteTokensModule()
      return null
    },
    transform(code, id) {
      const cleanId = id.split('?')[0] ?? ''
      if (cleanId === TOKENS_ENTRY || !/\.[cm]?[jt]sx?$/.test(cleanId)) return null
      const rewritten = rewriteVarsAccess(code, cleanId)
      if (rewritten === null) return null
      return { code: rewritten, map: null }
    },
  }
}
