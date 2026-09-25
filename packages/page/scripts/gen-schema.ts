// 生成并提交 schema/page.schema.json（需求 1、裁决 6）：页面 JSON 的 `$schema` 字段指向它，
// 编辑器据此做自动补全。做法与 packages/tokens/scripts/build.ts 一致：核心逻辑导出成一个不带副
// 作用的函数（供测试用freshness 校验），文件末尾的 CLI 入口只在直接执行本脚本时才落盘。
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { pageConfigSchema } from '../src/schema.js'
import { z } from '../src/zod-zh.js'

export function buildPageSchema(): unknown {
  return z.toJSONSchema(pageConfigSchema, { unrepresentable: 'any' })
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const pkgRoot = fileURLToPath(new URL('..', import.meta.url))
  const outPath = join(pkgRoot, 'schema', 'page.schema.json')
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, `${JSON.stringify(buildPageSchema(), null, 2)}\n`)
  console.log(`已生成 ${outPath}`)
}
