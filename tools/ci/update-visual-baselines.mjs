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
for (const [pkg, file] of [
  ['ui', 'components.test.tsx'], ['biz', 'components.test.tsx'], ['blocks', 'blocks.test.tsx'],
]) run('pnpm', ['--filter', `@ddmc-ds/${pkg}`, 'exec', 'vitest', 'run', '--project', 'browser', '-u', `test/browser/${file}`, '-t', '截图基准'])
run('pnpm', ['--filter', '@ddmc-ds/page', 'exec', 'vitest', 'run', '--project', 'browser', '-u', 'test/browser/page-dark.test.tsx', '-t', '整页暗色截图基准'])
run('pnpm', ['docs:thumbnails'])
const tracked = spawnSync('git', ['diff', '--name-only'], { encoding: 'utf8' }).stdout.trim().split('\n')
const added = spawnSync('git', ['ls-files', '--others', '--exclude-standard'], { encoding: 'utf8' }).stdout.trim().split('\n')
const paths = [...new Set([...tracked, ...added])].filter(path => path.endsWith('-chromium-darwin.png') || path.includes('thumbnails'))
writeFileSync('visual-baseline-changes.json', JSON.stringify({ commit: spawnSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).stdout.trim(), platform:process.platform, arch:process.arch, paths }, null, 2)+'\n')
console.log(`已生成 ${paths.length} 个变化文件，仍需逐张查看并提交；门禁保持独立运行。`)
