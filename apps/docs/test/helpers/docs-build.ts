// 共用：真跑一次 apps/docs 的 vite 生产构建（复用 apps/docs/vite.config.ts），输出到
// **本次调用专属的临时目录**，而不是仓库里的 `apps/docs/dist`。
//
// 为什么（阶段 4–5 修复波 Track 7，I6 的测试基础设施部分）：
// test/build-lazy.test.ts、test/build-css.test.ts、test/icon-gallery-chunk.test.ts 都在
// "unit"（node）project 里各自真跑一次 `vite build`，而 Vitest 默认并行跑同一 project 下的测试文件。
// 三个构建同时清空/写入同一个 outDir（构建产物 `dist/assets` 下现在有 900+ 个图标 chunk，清空 +
// 重建的窗口很长），实测会互相踩：A 正在读 `dist/assets` 数图标 chunk，B 的 `emptyOutDir` 正好把
// 它删掉 → 偶发 `dist/assets 下应该有一个 all-svgs-lazy-*.js chunk`；首屏体积那条也会读到半个产物。
// 各自一个 outDir 之后三者可以安全并行。
//
// 附带好处：跑测试不再覆盖开发者刚 `pnpm docs:build` 出来的 `apps/docs/dist`。
//
// 注意 `outDir` 在项目根之外，Vite 会要求显式 `emptyOutDir`（缺省值是"outDir 在 root 内才清空"）。
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'vite'

export interface DocsBuild {
  /** 本次构建的产物目录（绝对路径） */
  outDir: string
  /** 产物目录下的 assets/（Vite 把 chunk/css/图片都放这里） */
  assetsDir: string
  /** 删除本次构建的临时目录；best-effort（删除失败只告警，不让清理动作本身把测试判失败） */
  dispose: () => void
}

export async function buildDocs(appRoot: string): Promise<DocsBuild> {
  const outDir = mkdtempSync(join(tmpdir(), 'ddmc-docs-build-'))
  await build({
    root: appRoot,
    configFile: join(appRoot, 'vite.config.ts'),
    logLevel: 'silent',
    build: { outDir, emptyOutDir: true },
  })
  return {
    outDir,
    assetsDir: join(outDir, 'assets'),
    dispose: () => {
      try {
        rmSync(outDir, { recursive: true, force: true })
      } catch (err) {
        console.warn(`[docs-build] 清理临时产物目录失败（不影响断言）：${outDir}`, err)
      }
    },
  }
}
