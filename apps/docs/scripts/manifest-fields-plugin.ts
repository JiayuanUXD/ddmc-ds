// 文档站读的清单只带用到的字段（跟进计划 F6，补充说明裁定 3；来自接手分支 T6 评审）。
//
// dist-manifest/{components,blocks}.json 的每个条目有 rules（rules.md 全文）、propsSchema、variants、states 等很多字段（形状见
// packages/page/scripts/manifest.ts 的 ManifestEntry），是给 AI 与导出用的；文档站（src/data/manifest.ts）只用 name、label、layer 与
// tokens 里每项的 path、label、cssVar。整份读进来时，按需加载的清单 chunk 从 0.39 MB（T6 之前）涨到约 0.90 MB，多出来的几乎都是 rules 全文——
// 文档站显示使用规则读的是各组件自己的 rules.md（?raw 按需加载），用不着清单里这一份。
//
// 做法：src/data/manifest.ts 的 import.meta.glob 给两份清单加查询后缀 MANIFEST_FIELDS_QUERY，这里的 load 钩子认出它，读原文件、只留上面
// 几个字段，返回一个默认导出它们的 JS 模块。仍然用 import.meta.glob：文件不在时得到空对象（没跑过 `pnpm manifest`
// 也能构建），开发服务器照常盯着这两个文件（模块的 file 是去掉查询后缀的路径），重新生成清单后自动刷新。
// test/build-lazy.test.ts 钉住产物里清单 chunk 不含 rules 正文、propsSchema、variants。
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import type { ManifestEntry } from '../src/data/manifest.js'

/** 与 src/data/manifest.ts 的 import.meta.glob 的 query 一致 */
export const MANIFEST_FIELDS_QUERY = '?docs-fields'

const MANIFEST_ID = /[\\/]dist-manifest[\\/](?:components|blocks)\.json\?docs-fields$/

/** 清单条目只留文档站用到的字段 */
export function pickManifestFields(entries: readonly ManifestEntry[]): ManifestEntry[] {
  return entries.map(({ name, label, layer, tokens }) => ({
    name,
    label,
    layer,
    tokens: tokens.map(({ path, label: tokenLabel, cssVar }) => ({ path, label: tokenLabel, cssVar })),
  }))
}

export function manifestFieldsPlugin(): Plugin {
  return {
    name: 'ddmc-docs-manifest-fields',
    enforce: 'pre',
    load(id) {
      if (!MANIFEST_ID.test(id)) return
      const file = id.slice(0, -MANIFEST_FIELDS_QUERY.length)
      const picked = JSON.stringify(pickManifestFields(JSON.parse(readFileSync(file, 'utf8')) as ManifestEntry[]))
      // 返回 JS 模块：带查询后缀的 .json 不再按 JSON 模块处理（实测返回 JSON 文本时报「Missing export default」）。写成 JSON.parse
      // 字符串，与 Vite 处理大 JSON 的写法一致
      return { code: `export default JSON.parse(${JSON.stringify(picked)})\n`, moduleType: 'js' }
    },
  }
}
