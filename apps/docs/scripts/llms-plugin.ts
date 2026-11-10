// llms.txt 的提供方（设计说明 2026-11-10 §5）：开发服务器按请求提供，生产构建时放进产物根目录。内容怎么生成见 llms-source.ts。
//
// 开发服务器：第一次请求时生成，结果缓存；仓库里任何文件有改动（新增、修改、删除）就丢掉缓存，下一次请求重新生成，所以
// 组件、设计变量、文章改了，刷新就能看到新的，不需要重启。只认 /llms.txt、/llms-full.txt、/llms/**/*.md 这几个地址，其余请求原样放行。
// 生产构建：generateBundle 里把全部文件作为静态资源输出，路径与开发服务器相同。
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { buildLlms } from './llms-source.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** 请求的地址 → 文件的键；不是 llms 的地址返回 undefined */
export function llmsPathOf(url: string | undefined): string | undefined {
  if (!url) return undefined
  const pathname = url.split(/[?#]/)[0]!
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return undefined
  }
  return decoded === '/llms.txt' || decoded === '/llms-full.txt' || /^\/llms\/[^/]+\/[^/]+\.md$/.test(decoded) ? decoded.slice(1) : undefined
}

export function llmsPlugin(): Plugin {
  let cache: Promise<Map<string, string>> | undefined
  const files = () => (cache ??= buildLlms(REPO_ROOT).catch((error: unknown) => {
    // 生成失败不要把失败的结果缓存住：改好之后下一次请求要能重新生成
    cache = undefined
    throw error
  }))
  return {
    name: 'ddmc-docs-llms',
    configureServer(server) {
      const invalidate = (file: string) => {
        if (!file.includes('/node_modules/') && !file.includes('/.git/')) cache = undefined
      }
      server.watcher.on('add', invalidate).on('change', invalidate).on('unlink', invalidate)
      server.middlewares.use((req, res, next) => {
        const key = llmsPathOf(req.url)
        if (!key) return next()
        files().then(
          (all) => {
            const content = all.get(key)
            if (content === undefined) return next()
            res.setHeader('Content-Type', 'text/plain; charset=utf-8')
            res.end(content)
          },
          (error: unknown) => next(error),
        )
      })
    },
    async generateBundle() {
      for (const [fileName, source] of await files()) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}
