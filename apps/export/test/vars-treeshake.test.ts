// 按页裁剪设计变量的守卫：组件里凡是用到 `vars` 的源文件，都要能改写成按命名空间引用。
// 有一个文件改写不了（整体传递 `vars`、`vars[name]`、起了同名的局部变量），整份变量表就会跟着它打进每一页——页面照常显示，
// 只是体积悄悄涨回去（首页多约 55 KB），所以在这里直接点名。
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { rewriteVarsAccess } from '../scripts/vars-treeshake.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const SOURCE_DIRS = ['packages/ui/src', 'packages/biz/src', 'packages/blocks/src', 'packages/page/src', 'apps/export/src']
const IMPORTS_VARS = /import\s*\{[^}]*\bvars\b[^}]*\}\s*from\s*["']@ddmc-ds\/tokens["']/

const sourceFiles = SOURCE_DIRS.flatMap((dir) =>
  readdirSync(join(REPO_ROOT, dir), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !/\.(d|demos|test)\.tsx?$/.test(file))
    .map((file) => join(REPO_ROOT, dir, file)),
)

describe('按页裁剪设计变量', () => {
  it('组件源码里的 `vars` 都能改写成按命名空间引用', () => {
    let checked = 0
    const kept = sourceFiles.filter((file) => {
      // 插件拿到的是转译后的 JS，这里先同样转一道
      const code = ts.transpileModule(readFileSync(file, 'utf8'), {
        fileName: file,
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
      }).outputText
      if (!IMPORTS_VARS.test(code)) return false
      checked += 1
      return IMPORTS_VARS.test(rewriteVarsAccess(code, file) ?? code)
    })
    expect(checked, '前提：确实扫到了用 vars 的源文件').toBeGreaterThan(100)
    expect(kept.map((file) => relative(REPO_ROOT, file)), '这些文件会让整份设计变量打进每一页：请改成 vars.<命名空间>.<名字> 的写法').toEqual([])
  })
})
