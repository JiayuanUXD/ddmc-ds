// 导出页用：把 `@ddmc-ds/tokens` 的整包 `vars` 拆成按顶层命名空间（`vars.<ns>`）独立导出，
// 让 Rollup 在单文件构建时摇掉本页未用到的设计变量命名空间。优惠券也按字段拆分，避免首页只用会员色却带上全部券面变量。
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
// 保留给 `export.test.ts` 的「模拟摇树后重剪」守卫：把文档站专属 `docs`、搜索组件群 `search*`、超市页 `supermarket*` 与各业务组件群拆成按需摇树，
// 既为首页导出留出充足体积余量，也让现有未改动的摇树守卫继续成立。
const SPLIT_KEYS = new Set(Object.keys(vars).filter((key) =>
  key === 'docs' ||
  key.startsWith('search') ||
  key.startsWith('supermarket') ||
  key.startsWith('payment') ||
  key.startsWith('coupon') ||
  key.startsWith('frenzy') ||
  key.startsWith('quality') ||
  key.startsWith('soul') ||
  key.startsWith('keyboard') ||
  key.startsWith('ingredient') ||
  key.startsWith('review') ||
  key.startsWith('profile')))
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

function rewriteTokensModule(): string {
  const raw = readFileSync(TOKENS_ENTRY, 'utf8')
  const sf = ts.createSourceFile(TOKENS_ENTRY, raw, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS)
  const edits: TextEdit[] = []
  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.name.text === 'vars' && decl.initializer) {
        const splitKeys = [...SPLIT_KEYS].sort()
        const restVars = Object.fromEntries(
          Object.entries(vars as Record<string, unknown>).filter(([key]) => !SPLIT_KEYS.has(key)),
        )
        const lines = splitKeys.flatMap((key) => {
          const value = (vars as Record<string, unknown>)[key]
          if (key !== 'couponCard') return [`export const ${VAR_PREFIX}${key} = ${JSON.stringify(value)};`]
          const fields = Object.entries(value as Record<string, unknown>)
          return [
            ...fields.map(([field, entry]) => `export const ${VAR_PREFIX}${key}__${field} = ${JSON.stringify(entry)};`),
            // 整个命名空间与动态字段访问仍有完整对象；静态字段访问只保留对应导出。
            `export const ${VAR_PREFIX}${key} = {${fields.map(([field]) => `${JSON.stringify(field)}:${VAR_PREFIX}${key}__${field}`).join(',')}};`,
          ]
        })
        const fallback = `export const vars = ${JSON.stringify(restVars)};`
        edits.push({
          start: stmt.getStart(sf),
          end: stmt.getEnd(),
          replacement: [...lines, fallback].join('\n'),
        })
      }
    }
  }
  return edits.length > 0 ? applyEdits(raw, edits) : raw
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
  let usesRestVars = false
  const edits: TextEdit[] = []

  const visit = (node: ts.Node): void => {
    if (node === varsImport) return
    if (ts.isIdentifier(node) && node.text === localName && !isPropertyNamePosition(node)) {
      const parent = node.parent
      if (ts.isPropertyAccessExpression(parent) && parent.expression === node) {
        const key = parent.name.text
        if (SPLIT_KEYS.has(key)) {
          const fieldAccess = parent.parent
          if (key === 'couponCard' && ts.isPropertyAccessExpression(fieldAccess) && fieldAccess.expression === parent && Object.hasOwn(vars.couponCard, fieldAccess.name.text)) {
            const fieldKey = `${key}__${fieldAccess.name.text}`
            usedKeys.add(fieldKey)
            edits.push({ start: fieldAccess.getStart(sf), end: fieldAccess.getEnd(), replacement: `${VAR_PREFIX}${fieldKey}` })
          } else {
            usedKeys.add(key)
            edits.push({ start: parent.getStart(sf), end: parent.getEnd(), replacement: `${VAR_PREFIX}${key}` })
          }
          return
        }
        if (ALL_TOP_LEVEL_KEYS.has(key)) {
          usesRestVars = true
          return
        }
      }
      usesRestVars = true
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
    ...(usesRestVars ? [varsImport.getText(sf)] : []),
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
