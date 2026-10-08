// Vitest 的 globalSetup（跟进计划 F2 的交接事项，F2 修复轮 1 评审 M4 改成每次都重新生成）：文档站的测试不再依赖事先跑过 `pnpm manifest`，也不会用到过期的清单。
//
// 为什么需要：设计变量页与组件页的「用到的设计变量」读 dist-manifest/{components,blocks}.json（src/data/manifest.ts，用
// `import.meta.glob` 读，文件不在就得到空对象，页面只提示「先运行 pnpm manifest」）。dist-manifest/ 是构建产物、被 git 忽略，干净检出里没有它。
// 没有它时组件页的「设计变量」一节只有一句提示，页面比有清单时短得多，「在 Button 点『设计变量』…后退回到 #tokens，停在顶部栏下沿」
// （test/browser/component-page.test.tsx）里的 #tokens 标题下面没有足够的内容，滚不到顶部栏下沿，用例失败——干净检出上直接跑文档站测试就是红的，
// 要先手动 `pnpm manifest`。
//
// 现在由这里在 "browser" project 的用例开始前生成（vitest.config.ts）。原来只查两份文件在不在（在就不动）：拉了新代码之后留着的旧清单、中途中断的
// `pnpm manifest` 留下的半截文件都会被照单全收，长期用的检出与干净检出跑出的结果可能不一样（评审 M4）。现在每次都重新生成：跑的是 `pnpm manifest`
// 背后的同一个脚本（packages/page/scripts/manifest.ts；一次输出 tokens、components、blocks、pages 四份），实测一次 0.25–0.30 秒（12 次），没有理由省。
// 要是哪天一次要十几秒，再改成「任一来源文件比清单新才重新生成」。
// 生成写到 dist-manifest/ 里的一个临时子目录，成功了再把每个文件 rename 到位（同一个文件系统上的 rename 是原子的）：别的进程（同时跑的另一份文档站测试、
// 开发服务器）读清单时，读到的要么是旧的整份、要么是新的整份，不会读到写了一半的；失败时已有的清单原样留着，临时目录清掉。
// 用 `node --import tsx` 直接跑脚本，不经 pnpm：测试可以在没有 pnpm 的环境里（比如直接 `npx vitest`）跑，也不依赖 PATH。
// 脚本自己在 packages/page 目录下解析 tsx（那个包声明了它），所以工作目录必须是 packages/page。
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const PAGE_DIR = join(REPO_ROOT, 'packages/page')

/** 文档站读的两份清单（src/data/manifest.ts） */
export const REQUIRED_MANIFEST_FILES = ['components.json', 'blocks.json'] as const

/** 输出目录里缺哪几份清单 */
export function missingManifestFiles(outDir: string): string[] {
  return REQUIRED_MANIFEST_FILES.filter((name) => !existsSync(join(outDir, name)))
}

export interface GenerateManifestOptions {
  /** 生成清单的脚本（相对 packages/page，或绝对路径），默认 scripts/manifest.ts，也就是 `pnpm manifest` 背后的那个；测试用它换成一个会失败的脚本 */
  script?: string
}

/** 重新生成清单到 outDir（默认仓库根的 dist-manifest/，就是 `pnpm manifest` 的输出位置），每次都生成，已有的被原子地换掉。生成失败直接抛错，把脚本的输出带上，
 * 已有的清单原样留着：测试跑起来之前就说清楚原因，比留到某个用例里莫名其妙地红要好找。 */
export function generateManifest(outDir: string = join(REPO_ROOT, 'dist-manifest'), options: GenerateManifestOptions = {}): void {
  // 临时目录放在 outDir 里面：与目标在同一个文件系统上，rename 才是原子的；outDir 是 dist-manifest/ 时整个目录被 git 忽略，崩溃留下的临时目录不会冒到 git status 里
  const tmpDir = join(outDir, `.tmp-${process.pid}-${Date.now()}`)
  mkdirSync(tmpDir, { recursive: true })
  try {
    const result = spawnSync(process.execPath, ['--import', 'tsx', options.script ?? 'scripts/manifest.ts', '--out', tmpDir], { cwd: PAGE_DIR, encoding: 'utf8' })
    const missing = missingManifestFiles(tmpDir)
    if (result.status !== 0 || missing.length > 0) {
      throw new Error(
        `文档站测试需要最新的清单，重新生成失败（退出码 ${result.status}，仍缺 ${missing.join('、') || '无'}）。${outDir} 里已有的清单没有动。可以手动运行 pnpm manifest 看原因。\n` +
          `${result.stdout}${result.stderr}${result.error ? String(result.error) : ''}`,
      )
    }
    for (const name of readdirSync(tmpDir)) renameSync(join(tmpDir, name), join(outDir, name))
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
}

export default function setup(): void {
  generateManifest()
}
