// 文档站读的清单只带用到的字段（跟进计划 F6，补充说明裁定 3；来自接手分支 T6 评审）。
//
// dist-manifest/{components,blocks}.json 的每个条目有 rules（rules.md 全文）、propsSchema、variants、states 等很多字段（形状见
// packages/page/scripts/manifest.ts 的 ManifestEntry），是给 AI 与导出用的；文档站（src/data/manifest.ts）只用 name、label、layer 与
// tokens 里每项的 path、label、cssVar。整份读进来时，按需加载的清单 chunk 从 0.39 MB（T6 之前）涨到约 0.90 MB，多出来的几乎都是 rules 全文——
// 文档站显示使用规则读的是各组件自己的 rules.md（?raw 按需加载），用不着清单里这一份。
//
// 做法：src/data/manifest.ts 的 import.meta.glob 给两份清单加查询后缀 MANIFEST_FIELDS_QUERY，这里的 load 钩子认出它，读原文件、只留上面
// 几个字段，返回一个默认导出它们的 JS 模块。仍然用 import.meta.glob：文件不在时得到空对象（没跑过 `pnpm manifest` 也能构建）。
// 开发服务器（F6 评审 Important 1）：清单在仓库根的 dist-manifest/，在项目根（apps/docs）之外，自己 load 的文件 Vite 不会自动去盯——实测
// （Vite 8.3.0）不登记就收不到 change、模块不失效，重新生成清单后一直是旧内容。所以 load 里 this.addWatchFile 登记它，改了以后模块失效、
// 再请求是新内容（test/manifest-fields-plugin.test.ts 用真实的开发服务器钉住）。
// 查询后缀只有 MANIFEST_FIELDS_QUERY 一个出处（F6 评审 Minor 2）：下面的正则由它拼出；src/data/manifest.ts 的 import.meta.glob 参数必须是
// 字面量、引用不了常量，那里写同样的字面量，由 test/manifest-fields-plugin.test.ts 检查两者一致。
// test/build-lazy.test.ts 钉住产物里清单 chunk 不含 rules 正文、propsSchema、variants。
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import type { ManifestEntry } from '../src/data/manifest.js'

/** 与 src/data/manifest.ts 的 import.meta.glob 的 query 一致（那里只能写字面量，见顶部注释） */
export const MANIFEST_FIELDS_QUERY = '?docs-fields'

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const MANIFEST_ID = new RegExp(`[\\\\/]dist-manifest[\\\\/](?:components|blocks)\\.json${escapeRegExp(MANIFEST_FIELDS_QUERY)}$`)

/** 清单条目只留文档站用到的字段 */
export function pickManifestFields(entries: readonly ManifestEntry[]): ManifestEntry[] {
  return entries.map(({ name, label, layer, tokens }) => ({
    name,
    label,
    layer,
    tokens: tokens.map(({ path, label: tokenLabel, cssVar }) => ({ path, label: tokenLabel, cssVar })),
  }))
}

/** 清单目录的默认位置：项目根（文档站 apps/docs）往上两级的 dist-manifest/，即仓库根——与 src/data/manifest.ts 的 import.meta.glob 指向同一处 */
export function defaultManifestDir(projectRoot: string): string {
  return resolve(projectRoot, '../../dist-manifest')
}

/** 两份清单的文件名 */
const MANIFEST_FILES = ['components.json', 'blocks.json']

export interface ManifestFieldsPluginOptions {
  /** 清单目录（默认 defaultManifestDir(项目根)）：开发服务器启动时就盯着这里的两份清单 */
  manifestDir?: string
}

export function manifestFieldsPlugin(options: ManifestFieldsPluginOptions = {}): Plugin {
  return {
    name: 'ddmc-docs-manifest-fields',
    enforce: 'pre',
    // 组件暗黑模式 D5 评审 Minor 9：开发服务器一启动就把两份清单加进监听，不等第一次请求时 load 里的 addWatchFile。macOS 上 chokidar 用 FSEvents，
    // 登记之后系统层的事件流要过一会儿才生效（test/manifest-fields-plugin.test.ts 的说明）；启动时就登记，第一次请求清单、紧接着重新生成清单的情况下
    // 事件流早已生效。load 里的 addWatchFile 照旧保留（清单目录不在默认位置、或启动时还没有清单文件时靠它）
    configureServer(server) {
      const dir = options.manifestDir ?? defaultManifestDir(server.config.root)
      server.watcher.add(MANIFEST_FILES.map((name) => join(dir, name)))
    },
    load(id) {
      if (!MANIFEST_ID.test(id)) return
      const file = id.slice(0, -MANIFEST_FIELDS_QUERY.length)
      // 清单在项目根之外，不登记的话开发服务器不盯它（见顶部注释）
      this.addWatchFile(file)
      const picked = JSON.stringify(pickManifestFields(JSON.parse(readFileSync(file, 'utf8')) as ManifestEntry[]))
      // 返回 JS 模块：带查询后缀的 .json 不再按 JSON 模块处理（实测返回 JSON 文本时报「Missing export default」）。写成 JSON.parse
      // 字符串，与 Vite 处理大 JSON 的写法一致
      return { code: `export default JSON.parse(${JSON.stringify(picked)})\n`, moduleType: 'js' }
    },
  }
}
