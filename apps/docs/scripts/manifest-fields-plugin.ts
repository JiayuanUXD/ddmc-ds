// 文档站读的清单改为运行时加载：构建时把 dist-manifest/{components,blocks}.json 裁成只带用到的字段，合成一个静态文件
// docs-manifest.json 放进产物根目录；浏览器在需要时（组件页的「设计变量」一节、设计变量页展开「详情」）才 fetch，不再打进任何 JS chunk。
//
// 裁字段：原清单每个条目有 rules 全文、propsSchema、variants 等很多字段（形状见 packages/page/scripts/manifest.ts 的 ManifestEntry），
// 文档站只用 name、label、layer 与 tokens 里每项的 path、label、cssVar（src/data/manifest.ts）。
// 清单不存在（没跑过 `pnpm manifest`）时 available 为 false，文档站提示先运行它，构建不报错。
// 开发服务器：中间件按请求实时读文件，重新生成清单后刷新页面就是新内容，不需要模块失效；configureServer 里照旧把两份清单加进监听
// （清单在项目根之外，文件变化时让页面整页刷新）。
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import type { ManifestEntry } from '../src/data/manifest.js'

/** 产物与开发服务器里的文件名（相对站点根） */
export const MANIFEST_ASSET_NAME = 'docs-manifest.json'

/** 清单条目只留文档站用到的字段 */
export function pickManifestFields(entries: readonly ManifestEntry[]): ManifestEntry[] {
  return entries.map(({ name, label, layer, tokens }) => ({
    name,
    label,
    layer,
    tokens: tokens.map(({ path, label: tokenLabel, cssVar }) => ({ path, label: tokenLabel, cssVar })),
  }))
}

/** 清单目录的默认位置：项目根（文档站 apps/docs）往上两级的 dist-manifest/，即仓库根 */
export function defaultManifestDir(projectRoot: string): string {
  return resolve(projectRoot, '../../dist-manifest')
}

/** 两份清单的文件名 */
const MANIFEST_FILES = ['components.json', 'blocks.json']

/** 运行时加载的文件内容：至少有一份清单文件时 available 为 true */
export function buildManifestPayload(dir: string): { available: boolean; entries: ManifestEntry[] } {
  const present = MANIFEST_FILES.map((name) => join(dir, name)).filter((file) => existsSync(file))
  const entries = present.flatMap((file) => pickManifestFields(JSON.parse(readFileSync(file, 'utf8')) as ManifestEntry[]))
  return { available: present.length > 0, entries }
}

export interface ManifestFieldsPluginOptions {
  /** 清单目录（默认 defaultManifestDir(项目根)） */
  manifestDir?: string
}

export function manifestFieldsPlugin(options: ManifestFieldsPluginOptions = {}): Plugin {
  let root = process.cwd()
  const dirOf = () => options.manifestDir ?? defaultManifestDir(root)
  return {
    name: 'ddmc-docs-manifest-fields',
    configResolved(config) {
      root = config.root
    },
    configureServer(server) {
      const dir = dirOf()
      server.watcher.add(MANIFEST_FILES.map((name) => join(dir, name)))
      server.middlewares.use(`/${MANIFEST_ASSET_NAME}`, (_req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify(buildManifestPayload(dir)))
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: MANIFEST_ASSET_NAME, source: JSON.stringify(buildManifestPayload(dirOf())) })
    },
  }
}
