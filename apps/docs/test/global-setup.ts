// Vitest 的 globalSetup（跟进计划 F2 的交接事项）：文档站的测试不再依赖事先跑过 `pnpm manifest`。
//
// 为什么需要：设计变量页与组件页的「用到的设计变量」读 dist-manifest/{components,blocks}.json（src/data/manifest.ts，用
// `import.meta.glob` 读，文件不在就得到空对象，页面只提示「先运行 pnpm manifest」）。dist-manifest/ 是构建产物、被 git 忽略，干净检出里没有它。
// 没有它时组件页的「设计变量」一节只有一句提示，页面比有清单时短得多，「在 Button 点『设计变量』…后退回到 #tokens，停在顶部栏下沿」
// （test/browser/component-page.test.tsx）里的 #tokens 标题下面没有足够的内容，滚不到顶部栏下沿，用例失败——干净检出上直接跑文档站测试就是红的，
// 要先手动 `pnpm manifest`。
//
// 现在由这里在 "browser" project 的用例开始前补上（vitest.config.ts）：两份清单都在就什么也不做——手动生成过的清单不被覆盖，也不给每次测试多花时间；
// 缺任何一份就整体生成，跑的是 `pnpm manifest` 背后的同一个脚本（packages/page/scripts/manifest.ts，约 0.4 秒；一次输出 tokens、components、blocks、
// pages 四份，已有的那份被同样的输入重写一遍，内容不变）。
// 用 `node --import tsx` 直接跑脚本，不经 pnpm：测试可以在没有 pnpm 的环境里（比如直接 `npx vitest`）跑，也不依赖 PATH。
// 脚本自己在 packages/page 目录下解析 tsx（那个包声明了它），所以工作目录必须是 packages/page。
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** 文档站读的两份清单（src/data/manifest.ts） */
export const REQUIRED_MANIFEST_FILES = ['components.json', 'blocks.json'] as const

/** 输出目录里缺哪几份清单 */
export function missingManifestFiles(outDir: string): string[] {
  return REQUIRED_MANIFEST_FILES.filter((name) => !existsSync(join(outDir, name)))
}

/** 缺清单就生成到 outDir（默认仓库根的 dist-manifest/，就是 `pnpm manifest` 的输出位置）；返回是否生成了。生成失败直接抛错，把脚本的输出带上：
 * 测试跑起来之前就说清楚原因，比留到某个用例里莫名其妙地红要好找。 */
export function ensureManifest(outDir: string = join(REPO_ROOT, 'dist-manifest')): boolean {
  if (missingManifestFiles(outDir).length === 0) return false
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/manifest.ts', '--out', outDir], {
    cwd: join(REPO_ROOT, 'packages/page'),
    encoding: 'utf8',
  })
  const missing = missingManifestFiles(outDir)
  if (result.status !== 0 || missing.length > 0) {
    throw new Error(
      `文档站测试需要 ${outDir} 里的清单，生成失败（退出码 ${result.status}，仍缺 ${missing.join('、') || '无'}）。可以手动运行 pnpm manifest 看原因。\n` +
        `${result.stdout}${result.stderr}${result.error ? String(result.error) : ''}`,
    )
  }
  return true
}

export default function setup(): void {
  ensureManifest()
}
