// （拷自 iphone16pro-shell-evidence/scripts/entry-bytes.mjs，原样。）
// 量 pnpm docs:build 产物：首屏（index.html 一开始加载的 JS，算法同 apps/docs/test/build-lazy.test.ts 的 entryScriptPaths）与 preview.html 一开始加载的 JS、CSS 字节数，并列出文件。
// 用法（在仓库根目录，pnpm docs:build 之后）：node docs/superpowers/reports/2026-10-14-overlay-demo-width-evidence/scripts/entry-bytes.mjs apps/docs/dist
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const dist = process.argv[2]
for (const page of ['index.html', 'preview.html']) {
  const html = readFileSync(join(dist, page), 'utf8')
  const hrefs = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]))]
  const js = hrefs.filter((h) => h.endsWith('.js')).map((h) => statSync(join(dist, h.slice(1))).size).reduce((a, b) => a + b, 0)
  const css = hrefs.filter((h) => h.endsWith('.css')).map((h) => statSync(join(dist, h.slice(1))).size).reduce((a, b) => a + b, 0)
  console.log(page, 'JS', js, 'CSS', css, hrefs.join(' '))
}
