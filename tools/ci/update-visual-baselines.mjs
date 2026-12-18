// 手动更新有意的视觉变化；不替代 gates，也不自动提交。产物须逐张查看后再入库。
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
if (process.platform !== 'darwin' || process.arch !== 'arm64') throw new Error('截图基准只能在 Apple 芯片 Mac 上生成')
const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: 'inherit' })
  if (result.status !== 0) process.exit(result.status ?? 1)
}
run('pnpm', ['install', '--frozen-lockfile'])
run('pnpm', ['tokens:build'])
const scope=process.env.VISUAL_BASELINE_SCOPE??'all'
if(!['all','cart-review'].includes(scope)) throw new Error('未知截图范围')
for (const [pkg, file, pattern] of [
  ['ui', 'components.test.tsx', scope==='all'?'截图基准':'截图基准.*floating-action'],
  ...(scope==='all'?[['ui', 'overlays.test.tsx', '截图基准']]:[]),
  ['biz', 'components.test.tsx', scope==='all'?'截图基准':'截图基准.*cart-(gift-card|floating-actions)'],
  ['blocks', 'blocks.test.tsx', scope==='all'?'截图基准':'截图基准.*cart-(item-group|exchange)'],
]) run('pnpm', ['--filter', `@ddmc-ds/${pkg}`, 'exec', 'vitest', 'run', `test/browser/${file}`, '--project', 'browser', '--update=true', '-t', pattern])
// 整页基准按完整暗色检查顺序捕获，和 gates 一样先检查根节点与首尾屏采样。
// 只过滤截图用例会跳过滚动后的重新渲染，在新 Chromium 上留下圆角合成像素差异。
run('pnpm', ['--filter', '@ddmc-ds/page', 'exec', 'vitest', 'run', 'test/browser/page-dark.test.tsx', '--project', 'browser', '--update=true'])
run('pnpm', ['docs:thumbnails'])
const tracked = spawnSync('git', ['diff', '--name-only'], { encoding: 'utf8' }).stdout.trim().split('\n')
const added = spawnSync('git', ['ls-files', '--others', '--exclude-standard'], { encoding: 'utf8' }).stdout.trim().split('\n')
const paths = [...new Set([...tracked, ...added])].filter(path => path.endsWith('-chromium-darwin.png') || path.includes('thumbnails'))
writeFileSync('visual-baseline-changes.json', JSON.stringify({ commit: spawnSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).stdout.trim(), platform:process.platform, arch:process.arch, paths }, null, 2)+'\n')
console.log(`已生成 ${paths.length} 个变化文件，仍需逐张查看并提交；门禁保持独立运行。`)
